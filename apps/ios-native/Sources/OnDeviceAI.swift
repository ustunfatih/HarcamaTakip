import Foundation
import FoundationModels

/// On-device answering for the Asistan tab, using Apple's Foundation Models.
///
/// This is the tier-1 route in the three-tier design recorded in
/// `REDESIGN-PLAN.md` §7.2:
///
/// 1. **on-device** — this file. Free, offline, and the report never leaves the
///    phone. For a family finance app that last point is the whole argument.
/// 2. **server** — the existing `/api/ai/generate`, for devices without Apple
///    Intelligence and for questions this model is too small to handle well.
/// 3. **deterministic** — a locally composed summary, so an answer always
///    appears.
///
/// The model is small with a modest context window, so the report is *summarised
/// into a compact brief* rather than dumped in. Handing it the full payload
/// would blow the window and degrade the answer.
enum OnDeviceAI {
    /// Why the on-device route is not usable right now. Distinguishing these
    /// matters: `deviceNotEligible` is permanent for that phone, while
    /// `appleIntelligenceNotEnabled` and `modelNotReady` can resolve later, so
    /// the caller should keep trying rather than disabling the route forever.
    enum Unavailable: Equatable {
        case deviceNotEligible
        case appleIntelligenceNotEnabled
        case modelNotReady

        var isPermanent: Bool { self == .deviceNotEligible }

        /// Shown in Settings so the state is explainable rather than mysterious.
        var explanation: String {
            switch self {
            case .deviceNotEligible:
                return "Bu cihaz cihaz-içi yapay zekayı desteklemiyor; sorular sunucuya gönderilir."
            case .appleIntelligenceNotEnabled:
                return "Apple Intelligence kapalı. Ayarlar'dan açarsan sorular cihazdan yanıtlanır."
            case .modelNotReady:
                return "Model henüz indiriliyor. Hazır olduğunda sorular cihazdan yanıtlanır."
            }
        }
    }

    enum Status: Equatable {
        case available
        case unavailable(Unavailable)

        var isAvailable: Bool { self == .available }
    }

    static var status: Status {
        switch SystemLanguageModel.default.availability {
        case .available:
            return .available
        case .unavailable(let reason):
            switch reason {
            case .deviceNotEligible: return .unavailable(.deviceNotEligible)
            case .appleIntelligenceNotEnabled: return .unavailable(.appleIntelligenceNotEnabled)
            case .modelNotReady: return .unavailable(.modelNotReady)
            @unknown default: return .unavailable(.modelNotReady)
            }
        @unknown default:
            return .unavailable(.modelNotReady)
        }
    }

    private static let instructions = """
    Sen bir aile bütçesi asistanısın. Sana verilen rapor özetine dayanarak \
    Türkçe, kısa ve somut yanıtlar ver. Sadece verilen sayıları kullan; \
    veri yoksa "bu veri raporda yok" de. Tahmin uydurma. \
    En fazla üç cümle yaz ve tutarları ₺ ile yaz.
    """

    /// Answers `question` against a compact brief built from the report.
    /// Throws when the model is unavailable or declines, so the caller can fall
    /// through to the server route.
    static func answer(question: String, report: MobileReportBootstrap) async throws -> String {
        guard status.isAvailable else { throw AIRouteError.unavailable }

        let session = LanguageModelSession(instructions: instructions)
        let prompt = """
        RAPOR ÖZETİ
        \(brief(for: report))

        SORU
        \(question)
        """

        let response = try await session.respond(to: prompt)
        let text = response.content.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { throw AIRouteError.emptyAnswer }
        return text
    }

    /// A compact, model-readable digest of the report.
    ///
    /// Deliberately lossy: top categories rather than all of them, the headline
    /// movers rather than every driver, and no raw transaction list. The point
    /// is to fit the context window with the numbers a question is likely to be
    /// about.
    static func brief(for report: MobileReportBootstrap) -> String {
        var lines: [String] = ["Dönem: \(report.periodLabel)"]

        for metric in report.metrics.prefix(3) {
            lines.append("\(metric.label): \(metric.value)")
        }

        if let comparison = report.comparison, let delta = comparison.deltaAmount {
            let direction = delta <= 0 ? "daha az" : "daha fazla"
            lines.append("Önceki döneme göre: \(Money.format(abs(delta))) \(direction)")
        }

        if let pace = report.budgetPace {
            lines.append(
                "Bütçe: \(Money.format(pace.spentValue)) / \(pace.budgetTotalLabel) "
                + "(%\(Int(pace.usedPct.rounded())) kullanıldı, beklenen %\(Int(pace.pacePct.rounded())))"
            )
        }

        let categories = report.categories.prefix(8).map { "\($0.name) \($0.amount)" }
        if !categories.isEmpty {
            lines.append("Kategoriler: " + categories.joined(separator: ", "))
        }

        if let movers = report.movers, !movers.isEmpty {
            let text = movers.prefix(3).map {
                "\($0.name) \($0.direction == "up" ? "+" : "-")\(Money.format(abs($0.changeAmountValue)))"
            }
            lines.append("Öne çıkan değişimler: " + text.joined(separator: ", "))
        }

        if let upcoming = report.upcoming, upcoming.next30DaysCount > 0 {
            lines.append(
                "Önümüzdeki 30 gün: \(upcoming.next30DaysCount) planlı ödeme, "
                + Money.format(upcoming.next30DaysTotalValue)
            )
        }

        if let risk = report.budgetRisk {
            lines.append("Bütçe riski: \(risk.label) %\(risk.percent)")
        }

        if let average = report.historicalMonthlyAverage, average > 0 {
            lines.append("Geçmiş aylık ortalama: \(Money.format(average))")
        }

        if let leak = report.monthlyIntelligence?.topSmallLeak {
            lines.append(
                "Sık tekrar eden satıcı: \(leak.merchantName), "
                + "\(leak.transactionCount) işlemde \(Money.format(leak.totalAmount))"
            )
        }

        return lines.joined(separator: "\n")
    }
}

enum AIRouteError: Error, Equatable {
    case unavailable
    case emptyAnswer
}

/// Which tier produced an answer. Surfaced in the UI so the user can tell an
/// on-device reply from a server one from a local fallback.
enum AIRoute: String, Equatable {
    case onDevice
    case server
    case deterministic

    var label: String {
        switch self {
        case .onDevice: return "Cihazda yanıtlandı"
        case .server: return "Sunucuda yanıtlandı"
        case .deterministic: return "Deterministik özet"
        }
    }

    var symbol: String {
        switch self {
        case .onDevice: return "iphone"
        case .server: return "cloud"
        case .deterministic: return "cpu"
        }
    }
}
