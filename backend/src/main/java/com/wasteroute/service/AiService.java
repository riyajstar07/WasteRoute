package com.wasteroute.service;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.models.beta.AnthropicBeta;
import com.anthropic.models.beta.messages.*;
import com.wasteroute.config.AppProperties;
import com.wasteroute.dto.Views.AiReply;
import com.wasteroute.dto.Views.PointView;
import com.wasteroute.dto.Views.ReservationView;
import com.wasteroute.entity.Enums;
import com.wasteroute.entity.Vehicle;
import com.wasteroute.exception.ApiException;
import com.wasteroute.repository.VehicleRepository;
import com.wasteroute.security.AuthUser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Sahayak: voice / text commands, help chat, photo-to-complaint and admin summary.
 * The AI only understands and explains. Every action still goes through the normal services and their checks.
 * Without Claude credentials, commands and chat fall back to simple keyword rules so the app keeps working.
 */
@Service
public class AiService {
    private static final Logger log = LoggerFactory.getLogger(AiService.class);
    private static final Set<String> INTENTS = Set.of("FIND_POINT", "RESERVE", "CANCEL_RESERVATION", "MY_STATUS", "CHECKIN_HELP", "UNKNOWN");

    private final PointService pointService;
    private final ReservationService reservationService;
    private final VehicleRepository vehicles;
    private final DashboardService dashboard;
    private final ObjectMapper json;
    private final AppProperties props;
    private final AnthropicClient client; // null when no credentials are configured

    public AiService(PointService pointService, ReservationService reservationService, VehicleRepository vehicles,
                     DashboardService dashboard, ObjectMapper json, AppProperties props) {
        this.pointService = pointService;
        this.reservationService = reservationService;
        this.vehicles = vehicles;
        this.dashboard = dashboard;
        this.json = json;
        this.props = props;
        this.client = createClient();
    }

    private static AnthropicClient createClient() {
        boolean hasEnv = notBlank(System.getenv("ANTHROPIC_API_KEY")) || notBlank(System.getenv("ANTHROPIC_AUTH_TOKEN"));
        boolean hasProfile = Files.isDirectory(Path.of(System.getProperty("user.home"), ".config", "anthropic"));
        if (!hasEnv && !hasProfile) {
            log.info("Sahayak: no Claude credentials found, using built-in keyword rules");
            return null;
        }
        try {
            return AnthropicOkHttpClient.builder().fromEnv().timeout(Duration.ofSeconds(25)).maxRetries(1).build();
        } catch (Exception e) {
            log.warn("Sahayak: could not create Claude client ({}), using keyword rules", e.getMessage());
            return null;
        }
    }

    public boolean aiEnabled() { return client != null; }

    // ======================= voice / text command =======================
    public AiReply command(AuthUser au, String text, Double lat, Double lng) {
        String intent = null;
        boolean used = false;
        if (client != null) {
            try {
                String out = ask("""
                        You convert a waste-van driver's spoken request (Hindi, Hinglish or English) into one intent.
                        Intents: FIND_POINT (find a dumping point with space), RESERVE (reserve space at the best point),
                        CANCEL_RESERVATION, MY_STATUS (current reservation / what to do now), CHECKIN_HELP (how to scan QR / unload),
                        UNKNOWN. Reply with only JSON like {"intent":"FIND_POINT"} and nothing else.""", text, 100);
                intent = readIntent(out);
                used = intent != null;
            } catch (Exception e) {
                log.warn("Sahayak command failed, using rules: {}", e.getMessage());
            }
        }
        if (intent == null) intent = ruleIntent(text);
        return runIntent(au, intent, lat, lng, used);
    }

    private AiReply runIntent(AuthUser au, String intent, Double lat, Double lng, boolean aiUsed) {
        if (au.role() != Enums.Role.DRIVER && !intent.equals("UNKNOWN")) {
            return new AiReply(intent, "यह काम सिर्फ़ ड्राइवर के लिए है। आप Sahayak से कुछ भी पूछ सकते हैं।", null, aiUsed);
        }
        double la = lat == null ? props.demoLat() : lat;
        double lo = lng == null ? props.demoLng() : lng;
        switch (intent) {
            case "FIND_POINT", "RESERVE" -> {
                Vehicle van = vehicles.findFirstByDriverIdAndActiveTrue(au.id()).orElse(null);
                double load = van == null ? 1.0 : van.getCapacityTons();
                List<PointView> found = pointService.nearestAvailable(la, lo, load, 3, null);
                if (found.isEmpty()) {
                    return new AiReply(intent, "माफ़ कीजिए, पास में कोई ऐसा पॉइंट नहीं है जिसमें " + fmt(load)
                            + " टन की जगह हो। एडमिन को बता दिया गया है।", found, aiUsed);
                }
                PointView best = found.get(0);
                if (intent.equals("RESERVE")) {
                    try {
                        ReservationView r = reservationService.reserve(au, best.id());
                        return new AiReply(intent, best.name() + " पर " + fmt(r.loadTons()) + " टन जगह आपके लिए "
                                + props.holdMinutes() + " मिनट के लिए रिज़र्व हो गई। दूरी " + fmt(best.distanceKm()) + " किलोमीटर।", r, aiUsed);
                    } catch (ApiException e) {
                        return new AiReply(intent, "रिज़र्व नहीं हो पाया: " + e.getMessage(), found, aiUsed);
                    }
                }
                return new AiReply(intent, "सबसे पास " + best.name() + " है, " + fmt(best.distanceKm()) + " किलोमीटर दूर, "
                        + best.fillPercent() + " प्रतिशत भरा। " + fmt(best.freeSpaceTons())
                        + " टन जगह खाली है। रिज़र्व करने के लिए बोलिए: रिज़र्व करो।", found, aiUsed);
            }
            case "CANCEL_RESERVATION" -> {
                Optional<ReservationView> r = safeActive(au);
                if (r.isEmpty()) return new AiReply(intent, "आपका कोई रिज़र्वेशन चालू नहीं है।", null, aiUsed);
                reservationService.cancel(au, r.get().id());
                return new AiReply(intent, r.get().pointName() + " का रिज़र्वेशन कैंसल कर दिया गया।", null, aiUsed);
            }
            case "MY_STATUS" -> {
                Optional<ReservationView> r = safeActive(au);
                if (r.isEmpty()) return new AiReply(intent, "अभी कोई रिज़र्वेशन नहीं है। जगह ढूँढने के लिए बोलिए: खाली जगह बताओ।", null, aiUsed);
                return new AiReply(intent, r.get().pointName() + " पर आपकी जगह रिज़र्व है। " + (r.get().secondsLeft() / 60)
                        + " मिनट बचे हैं। वहाँ पहुँचकर QR स्कैन कीजिए।", r.get(), aiUsed);
            }
            case "CHECKIN_HELP" -> {
                return new AiReply(intent, "पॉइंट पर पहुँचकर 'चेक इन' दबाइए, बोर्ड पर लगा QR कोड कैमरे से स्कैन कीजिए, फिर 'डंप हो गया' दबाइए। आपको पॉइंट से 200 मीटर के अंदर होना चाहिए।", null, aiUsed);
            }
            default -> {
                return new AiReply("UNKNOWN", "माफ़ कीजिए, समझ नहीं आया। आप बोल सकते हैं: खाली जगह बताओ, रिज़र्व करो, कैंसल करो, या मेरा स्टेटस।", null, aiUsed);
            }
        }
    }

    private Optional<ReservationView> safeActive(AuthUser au) {
        try {
            return reservationService.myActive(au);
        } catch (ApiException e) {
            return Optional.empty();
        }
    }

    /** Keyword rules: used when no AI key is set or the AI call fails. */
    static String ruleIntent(String text) {
        String t = text.toLowerCase(Locale.ROOT);
        if (has(t, "cancel", "कैंसल", "रद्द", "hatao", "हटाओ")) return "CANCEL_RESERVATION";
        if (has(t, "reserve", "रिज़र्व", "रिजर्व", "book", "बुक")) return "RESERVE";
        if (has(t, "status", "स्टेटस", "kitna time", "कितना समय", "मेरा")) return "MY_STATUS";
        if (has(t, "qr", "scan", "स्कैन", "check in", "चेक इन", "dump kaise", "डंप कैसे")) return "CHECKIN_HELP";
        if (has(t, "jagah", "जगह", "khali", "खाली", "point", "पॉइंट", "kahan", "कहाँ", "कहां", "dump", "डंप", "find", "space", "nearest"))
            return "FIND_POINT";
        return "UNKNOWN";
    }

    private static boolean has(String t, String... words) {
        for (String w : words) if (t.contains(w)) return true;
        return false;
    }

    // ======================= help chat =======================
    public AiReply chat(AuthUser au, String message, Double lat, Double lng) {
        double la = lat == null ? props.demoLat() : lat;
        double lo = lng == null ? props.demoLng() : lng;
        if (client == null) {
            return new AiReply("CHAT", ruleHelp(message), null, false);
        }
        StringBuilder facts = new StringBuilder();
        facts.append("User role: ").append(au.role()).append('\n');
        facts.append("Rules: green below ").append(props.greenMax()).append("%, red from ").append(props.redMin())
                .append("%; reservation hold ").append(props.holdMinutes()).append(" min; check-in within ")
                .append(props.checkinRadiusMeters()).append(" m using the QR on the board; truck is alerted at ")
                .append(props.redMin()).append("% and 100%.\n");
        facts.append("Nearby points (name | distance km | fill % | free tons):\n");
        pointService.list(la, lo, null).stream().limit(6).forEach(p -> facts.append("- ").append(p.name()).append(" | ")
                .append(p.distanceKm()).append(" | ").append(p.fillPercent()).append(" | ").append(p.freeSpaceTons()).append('\n'));
        if (au.role() == Enums.Role.DRIVER) {
            safeActive(au).ifPresentOrElse(
                    r -> facts.append("Driver's active reservation: ").append(r.pointName()).append(", ")
                            .append(r.secondsLeft() / 60).append(" min left\n"),
                    () -> facts.append("Driver has no active reservation\n"));
        }
        try {
            String out = ask("""
                    You are Sahayak, the helper inside the WasteRoute app used by waste-van drivers, clearing-truck teams,
                    municipality admins and citizens in India. Many users cannot read well, so answer in very simple Hindi
                    (Devanagari script) in 1 to 3 short sentences that can be read aloud. Use the live facts below; do not invent
                    points or numbers. If the user asks for something the app cannot do, say so politely.

                    Live facts:
                    """ + facts, message, 400);
            return new AiReply("CHAT", out.trim(), null, true);
        } catch (Exception e) {
            log.warn("Sahayak chat failed: {}", e.getMessage());
            return new AiReply("CHAT", ruleHelp(message), null, false);
        }
    }

    static String ruleHelp(String message) {
        String t = message.toLowerCase(Locale.ROOT);
        if (has(t, "qr", "scan", "स्कैन", "check", "चेक"))
            return "पॉइंट पर पहुँचकर 'चेक इन' दबाइए और बोर्ड का QR कोड स्कैन कीजिए। आपको 200 मीटर के अंदर होना चाहिए।";
        if (has(t, "nahi dikh", "नहीं दिख", "missing", "kyun", "क्यों"))
            return "जो पॉइंट भरा हुआ है या जिसमें आपकी गाड़ी जितनी जगह नहीं है, वह लिस्ट में नहीं दिखता। नक्शे पर सारे पॉइंट रंग के साथ दिखते हैं।";
        if (has(t, "reserve", "रिज़र्व", "रिजर्व"))
            return "रिज़र्व दबाने पर 30 मिनट के लिए जगह आपके नाम हो जाती है। समय पर न पहुँचे तो जगह अपने आप छूट जाती है।";
        if (has(t, "complaint", "शिकायत", "कूड़ा", "kooda", "kachra", "कचरा"))
            return "सड़क पर कूड़ा दिखे तो 'रिपोर्ट करें' दबाइए, फोटो लीजिए और भेज दीजिए। जगह अपने आप जुड़ जाती है।";
        if (has(t, "color", "colour", "रंग", "hara", "लाल", "पीला"))
            return "हरा मतलब जगह है, पीला मतलब भरने वाला है, लाल मतलब भरा हुआ है और ट्रक को बुलाया गया है।";
        return "मैं सहायक हूँ। आप पूछ सकते हैं: QR कैसे स्कैन करें, रिज़र्व क्या है, रंग का मतलब, या शिकायत कैसे करें।";
    }

    // ======================= photo -> complaint =======================
    public Map<String, Object> complaintFromPhoto(MultipartFile photo) {
        if (client == null) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "AI_UNAVAILABLE", "AI is not set up. Please fill the details yourself.");
        }
        if (photo == null || photo.isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Photo is required");
        if (photo.getSize() > 5 * 1024 * 1024) throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Photo must be smaller than 5 MB");
        StorageService.extension(photo.getContentType()); // validates type
        try {
            String b64 = Base64.getEncoder().encodeToString(photo.getBytes());
            BetaImageBlockParam image = BetaImageBlockParam.builder()
                    .source(BetaBase64ImageSource.builder()
                            .data(b64)
                            .mediaType(BetaBase64ImageSource.MediaType.of(photo.getContentType()))
                            .build())
                    .build();
            MessageCreateParams params = base(300)
                    .system("""
                            Look at a citizen's photo of roadside waste in India. Reply with only JSON:
                            {"description": "<one short English sentence>", "wasteType": "HOUSEHOLD|PLASTIC|CONSTRUCTION|GARDEN|DEAD_ANIMAL|MIXED|OTHER",
                             "size": "SMALL|MEDIUM|LARGE", "isWaste": true|false}""")
                    .addUserMessageOfContentBlockParams(List.of(
                            BetaContentBlockParam.ofImage(image),
                            BetaContentBlockParam.ofText(BetaTextBlockParam.builder().text("Describe this waste.").build())))
                    .build();
            JsonNode node = json.readTree(extractJson(text(client.beta().messages().create(params))));
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("description", node.path("description").asString(""));
            m.put("wasteType", node.path("wasteType").asString("OTHER"));
            m.put("size", node.path("size").asString("MEDIUM"));
            m.put("isWaste", node.path("isWaste").asBoolean(true));
            return m;
        } catch (ApiException e) {
            throw e;
        } catch (IOException | RuntimeException e) {
            log.warn("Sahayak photo analysis failed: {}", e.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "AI_UNAVAILABLE", "AI could not read the photo. Please fill the details yourself.");
        }
    }

    // ======================= admin summary =======================
    public AiReply adminSummary() {
        Map<String, Object> s = dashboard.summary();
        String fallback = "आज " + s.get("tonsCollectedToday") + " टन कूड़ा " + s.get("tripsToday") + " ट्रिप में आया। "
                + s.get("redPoints") + " पॉइंट लाल हैं, " + s.get("openEscalations") + " एस्केलेशन खुले हैं और "
                + s.get("openComplaints") + " शिकायतें बाकी हैं। ट्रक औसतन " + s.get("avgTruckResponseMinutes") + " मिनट में पहुँचे।";
        if (client == null) return new AiReply("SUMMARY", fallback, s, false);
        try {
            String out = ask("""
                    Write a 3 to 4 sentence plain-language summary in simple Hindi (Devanagari) for a municipality officer,
                    using only these numbers. Mention what needs action first.""",
                    s.toString() + "\nBusiest points (7 days): " + dashboard.busiestPoints(), 400);
            return new AiReply("SUMMARY", out.trim(), s, true);
        } catch (Exception e) {
            log.warn("Sahayak summary failed: {}", e.getMessage());
            return new AiReply("SUMMARY", fallback, s, false);
        }
    }

    // ======================= Claude helpers =======================
    private MessageCreateParams.Builder base(long maxTokens) {
        return MessageCreateParams.builder()
                .model(props.aiModel())
                .maxTokens(maxTokens)
                .outputConfig(BetaOutputConfig.builder().effort(BetaOutputConfig.Effort.LOW).build())
                .addBeta(AnthropicBeta.SERVER_SIDE_FALLBACK_2026_07_01)
                .fallbacksDefault();
    }

    private String ask(String system, String user, long maxTokens) {
        MessageCreateParams params = base(maxTokens).system(system).addUserMessage(user).build();
        return text(client.beta().messages().create(params));
    }

    private static String text(BetaMessage msg) {
        if (msg.stopReason().map(r -> r.toString().equals("refusal")).orElse(false)) {
            throw new IllegalStateException("model declined");
        }
        StringBuilder sb = new StringBuilder();
        msg.content().forEach(b -> b.text().ifPresent(t -> sb.append(t.text())));
        return sb.toString();
    }

    private String readIntent(String out) {
        try {
            String intent = json.readTree(extractJson(out)).path("intent").asString("");
            return INTENTS.contains(intent) ? intent : null;
        } catch (Exception e) {
            return null;
        }
    }

    static String extractJson(String s) {
        Matcher m = Pattern.compile("\\{.*}", Pattern.DOTALL).matcher(s);
        if (!m.find()) throw new IllegalArgumentException("no JSON in AI reply");
        return m.group();
    }

    private static String fmt(double d) {
        return d == Math.rint(d) ? String.valueOf((long) d) : String.valueOf(Math.round(d * 10) / 10.0);
    }

    private static boolean notBlank(String s) { return s != null && !s.isBlank(); }
}
