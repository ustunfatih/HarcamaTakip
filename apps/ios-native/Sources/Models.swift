import Foundation

// Schema v2 payload from GET /api/mobile/v1/report/bootstrap.
// All fields added after v1 are optional so an older payload still decodes and
// a newer payload never crashes an older build. Numeric fields are plain
// optionals (NOT `= nil`, which Swift would exclude from Codable synthesis).

struct MobileSession: Codable, Sendable, Equatable {
    let userId: String
    let displayName: String
    let tenantKey: String
    let flag: String?
    let defaultBudgetId: String?
    let roles: [String]
}

struct ReportMetric: Codable, Sendable, Identifiable, Equatable {
    var id: String { label }
    let label: String
    let value: String
    let numericValue: Double?
    let unit: String?
    let detail: String
    let tone: String
}

struct ReportFocusArea: Codable, Sendable, Identifiable, Equatable {
    var id: String { title }
    let title: String
    let body: String
}

struct ReportPayeeBreakdown: Codable, Sendable, Identifiable, Equatable, Hashable {
    var id: String { name }
    let name: String
    let amount: String
    let amountValue: Double?
    let transactionCount: Int?
}

struct ReportCategoryBreakdown: Codable, Sendable, Identifiable, Equatable, Hashable {
    let id: String
    let name: String
    let amount: String
    let amountValue: Double?
    let transactionCount: Int
    let shareLabel: String
    let sharePercent: Int?
    let previousAmountValue: Double?
    let budgetTargetValue: Double?
    let payees: [ReportPayeeBreakdown]
}

struct ReportComparisonPoint: Codable, Sendable, Identifiable, Equatable {
    var id: Int { index }
    let index: Int
    let label: String
    let current: Double?
    let previous: Double
}

struct ReportComparisonChart: Codable, Sendable, Equatable {
    let title: String
    let subtitle: String
    let currentLabel: String
    let previousLabel: String
    let currentTotal: String
    let currentTotalValue: Double?
    let previousTotal: String
    let previousTotalValue: Double?
    let deltaAmount: Double?
    let deltaLabel: String
    let deltaTone: String
    let points: [ReportComparisonPoint]
}

struct ReportWeekdayPoint: Codable, Sendable, Identifiable, Equatable {
    var id: Int { index }
    let index: Int
    let shortLabel: String
    let fullLabel: String
    let amount: String
    let amountValue: Double
    let transactionCount: Int
    let share: Int
}

struct ReportWeekdayRhythm: Codable, Sendable, Equatable {
    let title: String
    let subtitle: String
    let averageLabel: String
    let busiestDayLabel: String
    let points: [ReportWeekdayPoint]
}

// MARK: - Schema v2 additions

struct MobileTransaction: Codable, Sendable, Identifiable, Equatable {
    let id: String
    let date: String
    let payee: String
    let categoryId: String
    let categoryName: String
    let amountValue: Double
    let flagColor: String?
    let accountName: String?
    let needsPayee: Bool?
}

struct MobileYTD: Codable, Sendable, Equatable {
    let totalValue: Double
    let totalLabel: String
    let deltaValue: Double
    let deltaLabel: String
    /// v3. Optional so a v2 server keeps decoding.
    let monthlySeries: MobileYtdMonthlySeries?
}

/// Per-month spend for the year-over-year bars. Both arrays are 12 long and
/// indexed by calendar month (0 = Ocak). Mirrors `YtdMonthlySeries` in types.ts.
struct MobileYtdMonthlySeries: Codable, Sendable, Equatable {
    let current: [Double]
    let previous: [Double]
    /// Months of the current year that have started; the chart must not draw
    /// bars past this or it shows zero-height months that have not happened.
    let elapsedMonths: Int
    let currentYear: Int
    let previousYear: Int

    /// Current-year value for `month` (0-based), or nil once past the elapsed
    /// window — nil means "draw nothing", which is not the same as zero spend.
    func currentValue(month: Int) -> Double? {
        guard month >= 0, month < current.count, month < elapsedMonths else { return nil }
        return current[month]
    }

    func previousValue(month: Int) -> Double {
        guard month >= 0, month < previous.count else { return 0 }
        return previous[month]
    }
}

/// v3. Spend against budget with a pace marker at the elapsed share of the
/// period, so the bar reads as ahead/behind rather than just a percentage.
struct MobileBudgetPace: Codable, Sendable, Equatable {
    let spentValue: Double
    let budgetTotalValue: Double
    let budgetTotalLabel: String
    let usedPct: Double
    let pacePct: Double
    let daysLeft: Int
    let remainingValue: Double
    let remainingLabel: String
    let dailyAllowanceValue: Double
    let dailyAllowanceLabel: String
    let isAhead: Bool
    let stateText: String
}

struct MobileMover: Codable, Sendable, Identifiable, Equatable {
    var id: String { name }
    let name: String
    let changeAmountValue: Double
    let changePercent: Int?
    let direction: String
}

struct MobileUpcomingItem: Codable, Sendable, Identifiable, Equatable {
    var id: String { "\(date)-\(payee)-\(amountValue)" }
    let date: String
    let payee: String
    let amountValue: Double
    let isRecurring: Bool
    let categoryName: String
}

struct MobileUpcomingMonth: Codable, Sendable, Identifiable, Equatable {
    var id: String { month }
    let month: String
    let label: String
    let totalValue: Double
    let items: [MobileUpcomingItem]
}

struct MobileUpcoming: Codable, Sendable, Equatable {
    let next30DaysTotalValue: Double
    let next30DaysCount: Int
    let months: [MobileUpcomingMonth]
}

struct MobileBudgetRisk: Codable, Sendable, Equatable {
    let label: String
    let percent: Int
    let overrunTotalValue: Double
    let count: Int
}

struct MobileFlagOption: Codable, Sendable, Identifiable, Equatable {
    var id: String { value }
    let value: String
    let label: String
}

struct MobilePersonSplit: Codable, Sendable, Identifiable, Equatable {
    var id: String { value }
    let value: String
    let label: String
    let amountValue: Double
    let percent: Int
}

struct MobileAccount: Codable, Sendable, Identifiable, Equatable {
    let id: String
    let name: String
}


// MARK: - v3 narrative payloads
//
// Built by the web's TypeScript modules, which the server imports directly so
// there is one implementation (see `server/mobileReportBootstrap.js`). Only the
// fields the app renders are modelled — Codable ignores the rest, so the deeper
// intelligence-panel sections can be added in Phase 16 without a schema change.

/// Feeds the four Nabız pulse cards and the intelligence panel.
struct MobileMonthlyIntelligence: Codable, Sendable, Equatable {
    let narrative: MobileIntelligenceNarrative?
    let spendingDrivers: [MobileSpendingDriver]
    let merchantBehavior: [MobileMerchantBehavior]
    let anomalyTimeline: [MobileAnomalyEvent]
    let fixedCostDrift: [MobileFixedCostDrift]?
    let spendingTempo: MobileSpendingTempo?
    let householdComparison: [MobileHouseholdMember]?
    let categoryExplanations: [MobileCategoryExplanation]?
    let scheduledCommand: MobileScheduledCommand?
    let accountHealth: MobileAccountHealth?

    /// SIÇRAMA — the biggest riser against the previous period.
    var topRiser: MobileSpendingDriver? {
        spendingDrivers.filter { $0.deltaAmount > 0 }.max { $0.deltaAmount < $1.deltaAmount }
    }

    /// DÜŞÜŞ — the largest measured decrease in category spending.
    var largestSpendingDecline: MobileSpendingDriver? {
        spendingDrivers.filter { $0.deltaAmount < 0 }.min { $0.deltaAmount < $1.deltaAmount }
    }

    /// ANOMALİ — highest severity first; `info` events are not card-worthy.
    var headlineAnomaly: MobileAnomalyEvent? {
        anomalyTimeline.first { $0.severity == "high" } ?? anomalyTimeline.first { $0.severity == "watch" }
    }

    /// KÜÇÜK KAÇAK — small but frequent. The web's threshold is 4+ transactions.
    var topSmallLeak: MobileMerchantBehavior? {
        merchantBehavior
            .filter { $0.transactionCount >= 4 && $0.totalAmount > 0 }
            .max { $0.transactionCount < $1.transactionCount }
    }
}

/// v3, second wave: the sections the intelligence panel renders below the
/// pulse cards. Every one is optional so a payload that predates them decodes.
struct MobileSpendingTempo: Codable, Sendable, Equatable {
    let elapsedDays: Int
    let totalDays: Int
    let dailyAverage: Double
    let projectedTotal: Double
    let previousDailyAverage: Double
    let tempoPct: Double?
    let weekendSharePct: Double
    /// "calm" | "steady" | "fast"
    let status: String
    let explanation: String
}

struct MobileFixedCostDrift: Codable, Sendable, Identifiable, Equatable {
    let id: String
    let merchantName: String
    let categoryName: String
    let currentAmount: Double
    let previousAmount: Double
    let deltaAmount: Double
    let cadence: String
    let explanation: String
}

struct MobileHouseholdMember: Codable, Sendable, Identifiable, Equatable {
    let id: String
    let label: String
    let totalAmount: Double
    let transactionCount: Int
    let sharePct: Double
    let topCategoryName: String?
    let topMerchantName: String?
}

struct MobileCategoryExplanation: Codable, Sendable, Identifiable, Equatable {
    var id: String { categoryId }
    let categoryId: String
    let categoryName: String
    let totalAmount: Double
    let previousAmount: Double
    let deltaAmount: Double
    let transactionCount: Int
    let averageTransaction: Double
    let explanation: String
}

struct MobileScheduledCommand: Codable, Sendable, Equatable {
    let next30DaysTotal: Double
    let upcomingCount: Int
    let recurringCount: Int
    let pressureText: String
}

struct MobileAccountHealth: Codable, Sendable, Equatable {
    let totalBalance: Double
    let cashBalance: Double
    let debtBalance: Double
    let unclearedTotal: Double
    let accountCount: Int
    let warningCount: Int
    let summary: String
}

struct MobileIntelligenceNarrative: Codable, Sendable, Equatable {
    let title: String
    let periodLabel: String
    let executiveSummary: String
    let keyTakeaway: String
    let spendingStory: String
    let actionFocus: String
    let bulletHighlights: [String]
}

struct MobileSpendingDriver: Codable, Sendable, Identifiable, Equatable {
    let id: String
    let label: String
    let currentAmount: Double
    let previousAmount: Double
    let deltaAmount: Double
    let deltaPct: Double?
    let transactionCount: Int
    let explanation: String
}

struct MobileMerchantBehavior: Codable, Sendable, Identifiable, Equatable {
    let id: String
    let merchantName: String
    let totalAmount: Double
    let deltaAmount: Double
    let transactionCount: Int
    let averageAmount: Double
    let behavior: String
    let explanation: String
}

struct MobileAnomalyEvent: Codable, Sendable, Identifiable, Equatable {
    let id: String
    let date: String
    let title: String
    let description: String
    let amount: Double?
    /// "info" | "watch" | "high"
    let severity: String
}

/// Feeds the Rapor brief entry card and the Asistan "DESEN" insight.
struct MobileReportBrief: Codable, Sendable, Equatable {
    let selectedRangeSummary: MobileBriefRangeSummary?
    let fixedWeeklyComparison: MobileBriefComparison?
    let growthDrivers: [MobileBriefDriver]?
}

struct MobileBriefRangeSummary: Codable, Sendable, Equatable {
    let periodLabel: String
    let totalSpent: Double
    let summaryText: String?
}

struct MobileBriefComparison: Codable, Sendable, Equatable {
    let summaryText: String?
}

struct MobileBriefDriver: Codable, Sendable, Equatable {
    let label: String
    let amountDelta: Double
}

struct MobileReportBootstrap: Codable, Sendable, Equatable {
    let session: MobileSession
    let periodLabel: String
    let lastSyncedAtLabel: String
    /// v3, optional: raw `YYYY-MM-DD` bounds of the selected range.
    let rangeStart: String?
    let rangeEnd: String?
    let metrics: [ReportMetric]
    let comparison: ReportComparisonChart?
    let weekdayRhythm: ReportWeekdayRhythm?
    let categories: [ReportCategoryBreakdown]
    let focusAreas: [ReportFocusArea]
    // v2 (all optional)
    let schemaVersion: Int?
    let budgetId: String?
    let transactions: [MobileTransaction]?
    let ytd: MobileYTD?
    let movers: [MobileMover]?
    let upcoming: MobileUpcoming?
    let budgetRisk: MobileBudgetRisk?
    let personSplit: [MobilePersonSplit]?
    let flags: [MobileFlagOption]?
    let accounts: [MobileAccount]?
    // v3 (all optional)
    let budgetPace: MobileBudgetPace?
    let historicalMonthlyAverage: Double?
    let monthlyIntelligence: MobileMonthlyIntelligence?
    let reportBrief: MobileReportBrief?
}

// Pure search/filter projections over the payload — testable without AppStore.
extension MobileReportBootstrap {
    func transactions(forCategoryId categoryId: String) -> [MobileTransaction] {
        (transactions ?? []).filter { $0.categoryId == categoryId }
    }

    var missingPayeeTransactions: [MobileTransaction] {
        (transactions ?? []).filter { $0.needsPayee == true }
    }

    /// Search key: case- and diacritic-folded, locale-independent.
    ///
    /// `localizedCaseInsensitiveContains` folds using the *ambient* locale, which
    /// makes Turkish search results depend on the device's region: `I` folds to
    /// `i` under en_US but to `ı` under tr_TR, so "ULAŞIM" stops matching
    /// "Ulaşım" the moment the phone is not set to Turkish. Folding diacritics
    /// away instead makes matching deterministic *and* lets users type plain
    /// ASCII — "ulasim" finds "Ulaşım", which is what people actually type.
    /// `ı` (U+0131) and `İ` (U+0130) must be mapped explicitly: unlike ş/ğ/ü/ö/ç,
    /// the dotless i is a distinct base letter rather than a decomposable
    /// diacritic, so `.diacriticInsensitive` folding leaves it untouched and
    /// "ULASIM" would still miss "Ulaşım".
    static func searchKey(_ value: String) -> String {
        value
            .replacingOccurrences(of: "ı", with: "i")
            .replacingOccurrences(of: "İ", with: "i")
            .folding(options: [.caseInsensitive, .diacriticInsensitive], locale: nil)
    }

    /// Case/diacritic-insensitive search across payee, category, and amount digits.
    func searchTransactions(_ query: String) -> [MobileTransaction] {
        ReportSearchIndex(report: self).searchTransactions(query)
    }

    /// Categories whose name or any payee name matches the query.
    func searchCategories(_ query: String) -> [ReportCategoryBreakdown] {
        ReportSearchIndex(report: self).searchCategories(query)
    }
}

/// Search projections for one immutable report payload. The UI builds this when
/// report inputs change, so each keystroke only folds the query and scans the
/// already-normalized strings instead of re-folding every transaction/payee.
struct ReportSearchIndex {
    private struct TransactionEntry {
        let transaction: MobileTransaction
        let payeeKey: String
        let categoryKey: String
        let amountDigits: String
    }

    private struct CategoryEntry {
        let category: ReportCategoryBreakdown
        let nameKey: String
        let payeeKeys: [String]
    }

    private let transactionEntries: [TransactionEntry]
    private let categoryEntries: [CategoryEntry]

    init(report: MobileReportBootstrap?) {
        let transactions = report?.transactions ?? []
        let categories = report?.categories ?? []
        transactionEntries = transactions.map { transaction in
            TransactionEntry(
                transaction: transaction,
                payeeKey: MobileReportBootstrap.searchKey(transaction.payee),
                categoryKey: MobileReportBootstrap.searchKey(transaction.categoryName),
                amountDigits: String(Int(transaction.amountValue.rounded()))
            )
        }
        categoryEntries = categories.map { category in
            CategoryEntry(
                category: category,
                nameKey: MobileReportBootstrap.searchKey(category.name),
                payeeKeys: category.payees.map { MobileReportBootstrap.searchKey($0.name) }
            )
        }
    }

    func searchTransactions(_ query: String) -> [MobileTransaction] {
        let trimmed = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return [] }
        let needle = MobileReportBootstrap.searchKey(trimmed)
        return transactionEntries.compactMap { entry in
            guard entry.payeeKey.contains(needle)
                    || entry.categoryKey.contains(needle)
                    || entry.amountDigits.contains(trimmed) else { return nil }
            return entry.transaction
        }
    }

    func searchCategories(_ query: String) -> [ReportCategoryBreakdown] {
        let trimmed = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return [] }
        let needle = MobileReportBootstrap.searchKey(trimmed)
        return categoryEntries.compactMap { entry in
            guard entry.nameKey.contains(needle)
                    || entry.payeeKeys.contains(where: { $0.contains(needle) }) else { return nil }
            return entry.category
        }
    }
}

enum DemoData {
    static let session = MobileSession(
        userId: "fatih",
        displayName: "Fatih",
        tenantKey: "family-budget",
        flag: "fatih",
        defaultBudgetId: nil,
        roles: ["owner"]
    )

    static let report = MobileReportBootstrap(
        session: session,
        periodLabel: "1 Haziran - 9 Temmuz",
        lastSyncedAtLabel: "Demo veri · yerel önizleme",
        rangeStart: "2026-06-01",
        rangeEnd: "2026-07-09",
        metrics: [
            ReportMetric(label: "Aylık harcama", value: "₺42.850", numericValue: 42_850, unit: "currency", detail: "Önceki eş aralığa göre -8%", tone: "blue"),
            ReportMetric(label: "Günlük ortalama", value: "₺1.099", numericValue: 1_099, unit: "currency", detail: "39 günlük seçili aralık", tone: "green"),
            ReportMetric(label: "İşlem", value: "38", numericValue: 38, unit: "count", detail: "En büyük kategori: Market", tone: "amber")
        ],
        comparison: ReportComparisonChart(
            title: "Aylık kümülatif",
            subtitle: "Bu ay vs geçen ay",
            currentLabel: "Bu ay",
            previousLabel: "Geçen ay",
            currentTotal: "₺42.850",
            currentTotalValue: 42_850,
            previousTotal: "₺46.620",
            previousTotalValue: 46_620,
            deltaAmount: -3_770,
            deltaLabel: "₺3.770 daha az",
            deltaTone: "good",
            points: (1...9).map { day in
                ReportComparisonPoint(index: day, label: "\(day)", current: Double(day * 4_500), previous: Double(day * 5_000))
            }
        ),
        weekdayRhythm: ReportWeekdayRhythm(
            title: "Haftalık dağılım",
            subtitle: "Günlere göre harcama ritmi",
            averageLabel: "₺6.120 ortalama",
            busiestDayLabel: "Cumartesi en yoğun gün",
            points: [
                ("PZT", "Pazartesi"), ("SAL", "Salı"), ("ÇAR", "Çarşamba"),
                ("PER", "Perşembe"), ("CUM", "Cuma"), ("CMT", "Cumartesi"), ("PAZ", "Pazar")
            ].enumerated().map { index, value in
                ReportWeekdayPoint(index: index, shortLabel: value.0, fullLabel: value.1, amount: "₺\(3_200 + index * 760)", amountValue: Double(3_200 + index * 760), transactionCount: 3 + index, share: 25 + index * 9)
            }
        ),
        categories: [
            ReportCategoryBreakdown(id: "market", name: "Market", amount: "₺15.420", amountValue: 15_420, transactionCount: 14, shareLabel: "%36", sharePercent: 36, previousAmountValue: 14_100, budgetTargetValue: 15_000, payees: [ReportPayeeBreakdown(name: "Migros", amount: "₺7.820", amountValue: 7_820, transactionCount: 6), ReportPayeeBreakdown(name: "CarrefourSA", amount: "₺4.100", amountValue: 4_100, transactionCount: 4), ReportPayeeBreakdown(name: "Diğer", amount: "₺3.500", amountValue: 3_500, transactionCount: 4)]),
            ReportCategoryBreakdown(id: "ulasim", name: "Ulaşım", amount: "₺8.640", amountValue: 8_640, transactionCount: 8, shareLabel: "%20", sharePercent: 20, previousAmountValue: 9_000, budgetTargetValue: nil, payees: [ReportPayeeBreakdown(name: "Shell", amount: "₺4.620", amountValue: 4_620, transactionCount: 5), ReportPayeeBreakdown(name: "Uber", amount: "₺2.120", amountValue: 2_120, transactionCount: 3)]),
            ReportCategoryBreakdown(id: "ev", name: "Ev", amount: "₺7.300", amountValue: 7_300, transactionCount: 5, shareLabel: "%17", sharePercent: 17, previousAmountValue: 6_800, budgetTargetValue: 7_000, payees: [ReportPayeeBreakdown(name: "IKEA", amount: "₺3.900", amountValue: 3_900, transactionCount: 2), ReportPayeeBreakdown(name: "Koçtaş", amount: "₺2.100", amountValue: 2_100, transactionCount: 3)]),
            ReportCategoryBreakdown(id: "yemek", name: "Yemek", amount: "₺6.820", amountValue: 6_820, transactionCount: 7, shareLabel: "%16", sharePercent: 16, previousAmountValue: 7_200, budgetTargetValue: nil, payees: [ReportPayeeBreakdown(name: "Yemeksepeti", amount: "₺3.480", amountValue: 3_480, transactionCount: 4), ReportPayeeBreakdown(name: "Kahve Dünyası", amount: "₺1.740", amountValue: 1_740, transactionCount: 3)])
        ],
        focusAreas: [
            ReportFocusArea(title: "1. Market", body: "₺15.420 harcama · 14 işlem"),
            ReportFocusArea(title: "2. Ulaşım", body: "₺8.640 harcama · 8 işlem"),
            ReportFocusArea(title: "3. Ev", body: "₺7.300 harcama · 5 işlem")
        ],
        schemaVersion: 2,
        budgetId: "demo-budget",
        transactions: [
            MobileTransaction(id: "t1", date: "2026-07-09", payee: "Migros", categoryId: "market", categoryName: "Market", amountValue: 842.5, flagColor: "fatih", accountName: "Bonus", needsPayee: false),
            MobileTransaction(id: "t2", date: "2026-07-08", payee: "Shell", categoryId: "ulasim", categoryName: "Ulaşım", amountValue: 620, flagColor: nil, accountName: "Nakit", needsPayee: false)
        ],
        ytd: MobileYTD(
            totalValue: 284_000,
            totalLabel: "₺284.000",
            deltaValue: 18_000,
            deltaLabel: "Geçen yıla göre +7%",
            monthlySeries: MobileYtdMonthlySeries(
                current: [1200, 980, 1500, 1100, 1300, 1450, 700, 0, 0, 0, 0, 0],
                previous: [1000, 1100, 1250, 1050, 1200, 1400, 1350, 1300, 1150, 1250, 1400, 1600],
                elapsedMonths: 7,
                currentYear: 2026,
                previousYear: 2025
            )
        ),
        movers: [
            MobileMover(name: "Market", changeAmountValue: 1_320, changePercent: 9, direction: "up"),
            MobileMover(name: "Ulaşım", changeAmountValue: -360, changePercent: -4, direction: "down"),
            MobileMover(name: "Yemek", changeAmountValue: -380, changePercent: -5, direction: "down")
        ],
        upcoming: MobileUpcoming(
            next30DaysTotalValue: 4_200,
            next30DaysCount: 3,
            months: [
                MobileUpcomingMonth(month: "2026-07", label: "Temmuz 2026", totalValue: 1_200, items: [
                    MobileUpcomingItem(date: "2026-07-20", payee: "Kira", amountValue: 1_200, isRecurring: true, categoryName: "Ev")
                ]),
                MobileUpcomingMonth(month: "2026-08", label: "Ağustos 2026", totalValue: 3_000, items: [
                    MobileUpcomingItem(date: "2026-08-01", payee: "Sigorta", amountValue: 1_800, isRecurring: false, categoryName: "Sigorta"),
                    MobileUpcomingItem(date: "2026-08-20", payee: "Kira", amountValue: 1_200, isRecurring: true, categoryName: "Ev")
                ])
            ]
        ),
        budgetRisk: MobileBudgetRisk(label: "Market", percent: 103, overrunTotalValue: 420, count: 1),
        personSplit: [
            MobilePersonSplit(value: "fatih", label: "Fatih", amountValue: 24_000, percent: 56),
            MobilePersonSplit(value: "purple", label: "Şengül", amountValue: 12_850, percent: 30),
            MobilePersonSplit(value: "orange", label: "Barış", amountValue: 6_000, percent: 14)
        ],
        flags: [
            MobileFlagOption(value: "", label: "Tümü"),
            MobileFlagOption(value: "orange", label: "Barış"),
            MobileFlagOption(value: "purple", label: "Şengül"),
            MobileFlagOption(value: "fatih", label: "Fatih")
        ],
        accounts: [
            MobileAccount(id: "acc1", name: "Bonus"),
            MobileAccount(id: "acc2", name: "Nakit")
        ],
        budgetPace: MobileBudgetPace(
            spentValue: 2250,
            budgetTotalValue: 3000,
            budgetTotalLabel: "₺3.000",
            usedPct: 75,
            pacePct: 50,
            daysLeft: 15,
            remainingValue: 750,
            remainingLabel: "₺750",
            dailyAllowanceValue: 50,
            dailyAllowanceLabel: "₺50",
            isAhead: true,
            stateText: "Beklenenin üzerinde"
        ),
        historicalMonthlyAverage: 4500,
        monthlyIntelligence: MobileMonthlyIntelligence(
            narrative: MobileIntelligenceNarrative(
                title: "Temmuz raporu",
                periodLabel: "1 – 15 Temmuz 2026",
                executiveSummary: "Market tarafındaki artış dönemin ana hikayesi.",
                keyTakeaway: "Market harcaması geçen döneme göre belirgin yükseldi.",
                spendingStory: "Harcamalar ay ortasında yoğunlaştı.",
                actionFocus: "Market bütçesini gözden geçir.",
                bulletHighlights: ["Market %225 arttı", "Kahve 4 işlemde ₺540"]
            ),
            spendingDrivers: [
                MobileSpendingDriver(id: "market", label: "Market", currentAmount: 650, previousAmount: 200,
                                     deltaAmount: 450, deltaPct: 225, transactionCount: 2,
                                     explanation: "Market kaleminde ₺450 artış var."),
                MobileSpendingDriver(id: "ev", label: "Ev", currentAmount: 900, previousAmount: 1200,
                                     deltaAmount: -300, deltaPct: -25, transactionCount: 1,
                                     explanation: "Ev kaleminde harcama ₺300 azaldı; değişimin nedeni bu veriden anlaşılamıyor.")
            ],
            merchantBehavior: [
                MobileMerchantBehavior(id: "kahve", merchantName: "Kahve", totalAmount: 540, deltaAmount: 120,
                                       transactionCount: 4, averageAmount: 135, behavior: "frequent",
                                       explanation: "4 küçük işlem toplamda ₺540 ediyor.")
            ],
            anomalyTimeline: [
                MobileAnomalyEvent(id: "kira", date: "2026-07-09", title: "Büyük işlem",
                                   description: "₺900 tutarında tek işlem.", amount: 900, severity: "watch")
            ],
            fixedCostDrift: [
                MobileFixedCostDrift(id: "kira", merchantName: "Kira", categoryName: "Ev",
                                     currentAmount: 7300, previousAmount: 6800, deltaAmount: 500,
                                     cadence: "aylık", explanation: "Kira ₺500 arttı.")
            ],
            spendingTempo: MobileSpendingTempo(
                elapsedDays: 39, totalDays: 39, dailyAverage: 4761, projectedTotal: 42_850,
                previousDailyAverage: 5180, tempoPct: -8.1, weekendSharePct: 34,
                status: "steady", explanation: "Tempo geçen döneme göre biraz yavaş."
            ),
            householdComparison: [
                MobileHouseholdMember(id: "fatih", label: "Fatih", totalAmount: 18_400, transactionCount: 17,
                                      sharePct: 43, topCategoryName: "Market", topMerchantName: "Migros"),
                MobileHouseholdMember(id: "sengul", label: "Şengül", totalAmount: 14_200, transactionCount: 13,
                                      sharePct: 33, topCategoryName: "Ev", topMerchantName: "IKEA")
            ],
            categoryExplanations: [
                MobileCategoryExplanation(categoryId: "market", categoryName: "Market", totalAmount: 15_420,
                                          previousAmount: 14_100, deltaAmount: 1320, transactionCount: 14,
                                          averageTransaction: 1101, explanation: "Market kaleminde ₺1.320 artış var.")
            ],
            scheduledCommand: MobileScheduledCommand(
                next30DaysTotal: 4200, upcomingCount: 3, recurringCount: 2,
                pressureText: "Ağustos zamanlanmış giderlerde en yoğun ay görünüyor."
            ),
            accountHealth: MobileAccountHealth(
                totalBalance: 48_200, cashBalance: 52_000, debtBalance: 3800,
                unclearedTotal: 640, accountCount: 2, warningCount: 0,
                summary: "2 hesapta toplam bakiye ₺48.200."
            )
        ),
        reportBrief: MobileReportBrief(
            selectedRangeSummary: MobileBriefRangeSummary(
                periodLabel: "1 – 15 Temmuz 2026", totalSpent: 2090,
                summaryText: "Bu dönemde ₺2.090 harcandı."
            ),
            fixedWeeklyComparison: MobileBriefComparison(
                summaryText: "Bu hafta geçen haftaya göre daha yoğun geçti."
            ),
            growthDrivers: [MobileBriefDriver(label: "Market", amountDelta: 450)]
        )
    )
}
