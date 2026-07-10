import Foundation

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
    let numericValue: Double? = nil
    let unit: String? = nil
    let detail: String
    let tone: String
}

struct ReportFocusArea: Codable, Sendable, Identifiable, Equatable {
    var id: String { title }
    let title: String
    let body: String
}

struct ReportPayeeBreakdown: Codable, Sendable, Identifiable, Equatable {
    var id: String { name }
    let name: String
    let amount: String
    let amountValue: Double? = nil
}

struct ReportCategoryBreakdown: Codable, Sendable, Identifiable, Equatable {
    let id: String
    let name: String
    let amount: String
    let amountValue: Double? = nil
    let transactionCount: Int
    let shareLabel: String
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
    let currentTotalValue: Double? = nil
    let previousTotal: String
    let previousTotalValue: Double? = nil
    let deltaAmount: Double? = nil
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

struct MobileReportBootstrap: Codable, Sendable, Equatable {
    let session: MobileSession
    let periodLabel: String
    let lastSyncedAtLabel: String
    let metrics: [ReportMetric]
    let comparison: ReportComparisonChart?
    let weekdayRhythm: ReportWeekdayRhythm?
    let categories: [ReportCategoryBreakdown]
    let focusAreas: [ReportFocusArea]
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
        metrics: [
            ReportMetric(label: "Aylık harcama", value: "₺42.850", detail: "Önceki eş aralığa göre -8%", tone: "blue"),
            ReportMetric(label: "Günlük ortalama", value: "₺4.761", detail: "9 günlük seçili aralık", tone: "green"),
            ReportMetric(label: "İşlem", value: "38", detail: "En büyük kategori: Market", tone: "amber")
        ],
        comparison: ReportComparisonChart(
            title: "Aylık kümülatif",
            subtitle: "Bu ay vs geçen ay",
            currentLabel: "Bu ay",
            previousLabel: "Geçen ay",
            currentTotal: "₺42.850",
            previousTotal: "₺46.620",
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
            ReportCategoryBreakdown(id: "market", name: "Market", amount: "₺15.420", transactionCount: 14, shareLabel: "%36", payees: [ReportPayeeBreakdown(name: "Migros", amount: "₺7.820"), ReportPayeeBreakdown(name: "CarrefourSA", amount: "₺4.100"), ReportPayeeBreakdown(name: "Diğer", amount: "₺3.500")]),
            ReportCategoryBreakdown(id: "ulasim", name: "Ulaşım", amount: "₺8.640", transactionCount: 8, shareLabel: "%20", payees: [ReportPayeeBreakdown(name: "Shell", amount: "₺4.620"), ReportPayeeBreakdown(name: "Uber", amount: "₺2.120")]),
            ReportCategoryBreakdown(id: "ev", name: "Ev", amount: "₺7.300", transactionCount: 5, shareLabel: "%17", payees: [ReportPayeeBreakdown(name: "IKEA", amount: "₺3.900"), ReportPayeeBreakdown(name: "Koçtaş", amount: "₺2.100")]),
            ReportCategoryBreakdown(id: "yemek", name: "Yemek", amount: "₺6.820", transactionCount: 7, shareLabel: "%16", payees: [ReportPayeeBreakdown(name: "Yemeksepeti", amount: "₺3.480"), ReportPayeeBreakdown(name: "Kahve Dünyası", amount: "₺1.740")])
        ],
        focusAreas: [
            ReportFocusArea(title: "1. Market", body: "₺15.420 harcama · 14 işlem"),
            ReportFocusArea(title: "2. Ulaşım", body: "₺8.640 harcama · 8 işlem"),
            ReportFocusArea(title: "3. Ev", body: "₺7.300 harcama · 5 işlem")
        ]
    )
}
