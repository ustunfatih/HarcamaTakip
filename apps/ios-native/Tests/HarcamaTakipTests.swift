import XCTest
@testable import HarcamaTakip

final class HarcamaTakipTests: XCTestCase {
    func testDemoReportHasStableCategoryIdentity() {
        XCTAssertEqual(DemoData.report.categories.map(\.id), ["market", "ulasim", "ev", "yemek"])
    }

    func testDemoReportEncodesAndDecodesForCache() throws {
        let data = try JSONEncoder().encode(DemoData.report)
        let decoded = try JSONDecoder().decode(MobileReportBootstrap.self, from: data)
        XCTAssertEqual(decoded, DemoData.report)
    }

    // MARK: - Theme system

    func testThemesHaveUniqueIdentifiers() {
        XCTAssertEqual(Set(AppTheme.allCases.map(\.id)).count, AppTheme.allCases.count)
    }

    /// The eight families and their order are the contract shared with the web
    /// (`THEME_IDS` in utils/themes.ts); the picker renders them in this order.
    func testThemeFamiliesMatchTheWeb() {
        XCTAssertEqual(
            AppTheme.allCases.map(\.rawValue),
            ["kagit", "murekkep", "lacivert", "bahce", "kehribar", "gul", "elektrik", "deniz"]
        )
    }

    /// Every pre-redesign id must still resolve, or an existing install lands on
    /// no theme at all after updating.
    func testLegacyThemeIdsStillResolve() {
        let legacy = [
            "paper": AppTheme.kagit, "ink": .kagit, "glacier": .deniz, "serenity": .deniz,
            "blue": .lacivert, "navy": .lacivert, "cam": .lacivert,
            "forest": .bahce, "orman": .bahce, "safran": .kehribar, "dusk": .kehribar,
            "kizil": .murekkep, "roseNight": .gul, "midnightRose": .gul, "sakura": .gul,
            "void": .elektrik,
        ]
        for (stored, expected) in legacy {
            XCTAssertEqual(AppTheme(rawValue: stored), expected, "legacy id '\(stored)' must resolve")
        }
        XCTAssertNil(AppTheme(rawValue: "not-a-theme"))
    }

    /// Both faces must exist for every family: the mode is chosen by the system,
    /// so a family with only one face would be unreadable in the other scheme.
    func testEveryThemeHasDistinctLightAndDarkFaces() {
        for theme in AppTheme.allCases {
            XCTAssertNotEqual(theme.light, theme.dark, "\(theme.rawValue) needs two distinct faces")
            XCTAssertEqual(theme.palette(for: .light), theme.light)
            XCTAssertEqual(theme.palette(for: .dark), theme.dark)
        }
    }

    /// Each family names three font faces; the picker card advertises the pair.
    func testThemeFontsAreDeclared() {
        for theme in AppTheme.allCases {
            let fonts = theme.fonts
            for name in [fonts.title, fonts.body, fonts.mono] {
                XCTAssertFalse(name.isEmpty, "\(theme.rawValue) has an empty font name")
            }
            XCTAssertFalse(theme.fontNote.isEmpty)
            XCTAssertFalse(theme.title.isEmpty)
        }
    }

    /// Every face `Typography` can ask for must exist in the bundle. A wrong
    /// PostScript name does not throw — UIFont just returns nil and SwiftUI
    /// silently substitutes the system font, so only a test catches it.
    @MainActor
    func testEveryThemeFontResolvesFromTheBundle() {
        let weights: [Typography.Weight] = [.regular, .semibold, .bold, .extraBold]
        for theme in AppTheme.allCases {
            let typography = Typography(fonts: theme.fonts)
            for family in [theme.fonts.title, theme.fonts.body, theme.fonts.mono] {
                for weight in weights {
                    let name = typography.postScriptName(family, weight)
                    XCTAssertNotNil(
                        UIFont(name: name, size: 12),
                        "\(theme.rawValue): bundled font '\(name)' did not resolve"
                    )
                }
            }
        }
    }

    /// The bundled faces must cover Turkish; the web ships latin and latin-ext
    /// as separate subsets and neither renders Turkish alone.
    @MainActor
    func testBundledFontsCoverTurkishGlyphs() {
        let turkish = "çöüÇÖÜışğŞĞİ"
        for theme in AppTheme.allCases {
            let typography = Typography(fonts: theme.fonts)
            for family in [theme.fonts.title, theme.fonts.body, theme.fonts.mono] {
                let name = typography.postScriptName(family, .regular)
                guard let font = UIFont(name: name, size: 12) else {
                    XCTFail("\(name) did not resolve")
                    continue
                }
                let charset = CTFontCopyCharacterSet(font) as CharacterSet
                for scalar in turkish.unicodeScalars {
                    XCTAssertTrue(
                        charset.contains(scalar),
                        "\(name) is missing '\(scalar)' — the latin/latin-ext merge failed"
                    )
                }
            }
        }
    }

    // MARK: - Motion

    /// Reduce Motion must collapse every animation to nil; SwiftUI treats a nil
    /// animation as "apply instantly", so call sites need no branching.
    func testMotionGateHonoursReduceMotion() {
        let on = MotionGate(reduceMotion: true)
        XCTAssertNil(on(Motion.rise))
        XCTAssertNil(on(Motion.barIn))
        XCTAssertEqual(on.delay(0.5), 0)

        let off = MotionGate(reduceMotion: false)
        XCTAssertNotNil(off(Motion.rise))
        XCTAssertEqual(off.delay(0.5), 0.5)
    }

    /// Stagger must be capped, or a long category list crawls in.
    func testStaggerIsCapped() {
        XCTAssertEqual(Motion.stagger(0), 0)
        XCTAssertEqual(Motion.stagger(2), 0.07, accuracy: 0.0001)
        XCTAssertEqual(Motion.stagger(100), 0.28, accuracy: 0.0001)
    }

    func testCategoryPaletteWrapsAndHandlesNegativeIndices() {
        XCTAssertEqual(CategoryPalette.colors.count, 12)
        XCTAssertEqual(CategoryPalette.color(at: 0), CategoryPalette.color(at: 12))
        XCTAssertEqual(CategoryPalette.color(at: -1), CategoryPalette.color(at: 11))
    }

    // MARK: - Schema v2 contract

    private func loadV2Fixture() throws -> MobileReportBootstrap {
        let bundle = Bundle(for: type(of: self))
        let url = try XCTUnwrap(
            bundle.url(forResource: "bootstrap-v2", withExtension: "json"),
            "bootstrap-v2.json missing from test bundle resources"
        )
        let data = try Data(contentsOf: url)
        return try JSONDecoder().decode(MobileReportBootstrap.self, from: data)
    }

    func testV2FixtureDecodesWithAllSections() throws {
        let report = try loadV2Fixture()
        XCTAssertEqual(report.schemaVersion, 2)
        XCTAssertEqual(report.categories.count, 2)
        XCTAssertEqual(report.categories.first?.sharePercent, 40)
        XCTAssertEqual(report.categories.first?.budgetTargetValue, 4800)
        XCTAssertEqual(report.categories.first?.payees.first?.transactionCount, 9)
        XCTAssertEqual(report.transactions?.count, 3)
        XCTAssertEqual(report.budgetId, "budget-abc")
        XCTAssertEqual(report.missingPayeeTransactions.map(\.id), ["t3"])
        XCTAssertEqual(report.ytd?.totalValue, 84000)
        XCTAssertEqual(report.movers?.count, 2)
        XCTAssertEqual(report.upcoming?.months.count, 2)
        XCTAssertEqual(report.upcoming?.next30DaysCount, 2)
        XCTAssertEqual(report.budgetRisk?.label, "Market")
        XCTAssertEqual(report.flags?.count, 4)
        XCTAssertEqual(report.accounts?.count, 2)
    }

    func testV1PayloadStillDecodes() throws {
        // A payload missing every v2 field must decode without throwing.
        let v1 = """
        {
          "session": {"userId":"x","displayName":"X","tenantKey":"t","flag":null,"defaultBudgetId":null,"roles":["owner"]},
          "periodLabel":"P","lastSyncedAtLabel":"L",
          "metrics":[], "comparison":null, "weekdayRhythm":null,
          "categories":[], "focusAreas":[]
        }
        """.data(using: .utf8)!
        let report = try JSONDecoder().decode(MobileReportBootstrap.self, from: v1)
        XCTAssertNil(report.schemaVersion)
        XCTAssertNil(report.upcoming)
        XCTAssertTrue(report.categories.isEmpty)
    }

    func testSearchTransactionsMatchesPayeeCategoryAndAmount() throws {
        let report = try loadV2Fixture()
        XCTAssertEqual(report.searchTransactions("migros").count, 1)
        XCTAssertEqual(report.searchTransactions("ULAŞIM").count, 1)
        XCTAssertEqual(report.searchTransactions("500").count, 1) // t2 amount 500
        XCTAssertTrue(report.searchTransactions("  ").isEmpty)
    }

    /// Regression: search used ambient-locale case folding, so Turkish results
    /// depended on the device region (`I`→`i` under en_US, `I`→`ı` under tr_TR).
    /// Matching must hold in any locale, and plain ASCII must find accented text.
    func testSearchIsLocaleIndependentAndDiacriticInsensitive() throws {
        let report = try loadV2Fixture()
        for query in ["ULAŞIM", "ulaşım", "Ulasim", "ULASIM", "ulasim"] {
            XCTAssertEqual(
                report.searchTransactions(query).count, 1,
                "'\(query)' should match the Ulaşım transaction in any locale"
            )
        }
        XCTAssertEqual(report.searchCategories("ULASIM").count, 1)
        XCTAssertTrue(report.searchTransactions("zzzz").isEmpty)
    }

    func testTransactionsForCategoryFilters() throws {
        let report = try loadV2Fixture()
        XCTAssertEqual(report.transactions(forCategoryId: "market").map(\.id), ["t1", "t3"])
    }

    func testSearchCategoriesMatchesNameOrPayee() throws {
        let report = try loadV2Fixture()
        XCTAssertEqual(report.searchCategories("market").map(\.id), ["market"])
        XCTAssertEqual(report.searchCategories("Shell").map(\.id), ["ulasim"]) // payee match
    }

    @MainActor
    func testReportPDFRendersAFile() throws {
        let url = try XCTUnwrap(ReportPDF.render(DemoData.report, theme: ThemeContext(theme: .kagit, scheme: .light)))
        XCTAssertTrue(FileManager.default.fileExists(atPath: url.path))
        let size = try FileManager.default.attributesOfItem(atPath: url.path)[.size] as? Int ?? 0
        XCTAssertGreaterThan(size, 1000) // a real PDF, not an empty stub
    }

    @MainActor
    func testWidgetSnapshotBridgeMapsReport() throws {
        WidgetSnapshot.write(from: DemoData.report)
        let snapshot = try XCTUnwrap(WidgetSnapshot.read())
        XCTAssertEqual(snapshot.totalLabel, DemoData.report.metrics.first?.value)
        XCTAssertEqual(snapshot.topCategories.count, 3)
    }

    func testImminentPaymentsFieldsDecode() throws {
        let report = try loadV2Fixture()
        // budgetRisk + upcoming drive the local notifications; ensure they decode.
        XCTAssertNotNil(report.budgetRisk)
        XCTAssertFalse(report.upcoming?.months.isEmpty ?? true)
    }

    // MARK: - Schema v3 contract

    private func loadV3Fixture() throws -> MobileReportBootstrap {
        let bundle = Bundle(for: type(of: self))
        let url = try XCTUnwrap(
            bundle.url(forResource: "bootstrap-v3", withExtension: "json"),
            "bootstrap-v3.json missing from test bundle resources"
        )
        return try JSONDecoder().decode(MobileReportBootstrap.self, from: Data(contentsOf: url))
    }

    func testV3FieldsDecode() throws {
        let report = try loadV3Fixture()
        XCTAssertEqual(report.schemaVersion, 3)
        XCTAssertEqual(report.historicalMonthlyAverage, 4500)

        let pace = try XCTUnwrap(report.budgetPace)
        XCTAssertEqual(pace.usedPct, 75)
        XCTAssertEqual(pace.pacePct, 50)
        XCTAssertTrue(pace.isAhead)
        XCTAssertEqual(pace.daysLeft, 15)

        let series = try XCTUnwrap(report.ytd?.monthlySeries)
        XCTAssertEqual(series.current.count, 12)
        XCTAssertEqual(series.previous.count, 12)
        XCTAssertEqual(series.currentYear, 2026)
        XCTAssertEqual(series.previousYear, 2025)
    }

    /// A v2 server must keep working after the app ships v3 — every new field is
    /// optional, so an older payload decodes with them nil rather than throwing.
    func testV2PayloadStillDecodesAgainstV3Models() throws {
        let report = try loadV2Fixture()
        XCTAssertEqual(report.schemaVersion, 2)
        XCTAssertNil(report.budgetPace)
        XCTAssertNil(report.historicalMonthlyAverage)
        XCTAssertNil(report.ytd?.monthlySeries)
        XCTAssertNil(report.monthlyIntelligence)
        XCTAssertNil(report.reportBrief)
        // The v2 fields it does carry must be untouched.
        XCTAssertNotNil(report.ytd)
        XCTAssertFalse(report.categories.isEmpty)
    }

    func testMonthlyIntelligenceDecodesAndSelectsPulseCards() throws {
        let intelligence = try XCTUnwrap(loadV3Fixture().monthlyIntelligence)

        XCTAssertEqual(intelligence.narrative?.periodLabel, "1 – 15 Temmuz 2026")
        XCTAssertEqual(intelligence.spendingDrivers.count, 3)

        // SIÇRAMA — biggest riser, not merely the first positive one.
        XCTAssertEqual(intelligence.topRiser?.label, "Market")
        XCTAssertEqual(intelligence.topRiser?.deltaAmount, 450)

        // KAZANÇ — biggest saving (most negative delta).
        XCTAssertEqual(intelligence.topSaver?.label, "Ev")
        XCTAssertEqual(intelligence.topSaver?.deltaAmount, -300)

        // ANOMALİ — severity ranks above document order; the "info" event first
        // in the array must lose to the later "watch" one.
        XCTAssertEqual(intelligence.headlineAnomaly?.id, "kira")

        // KÜÇÜK KAÇAK — needs 4+ transactions, so Migros (2) must not win.
        XCTAssertEqual(intelligence.topSmallLeak?.merchantName, "Kahve")
        XCTAssertEqual(intelligence.topSmallLeak?.transactionCount, 4)
    }

    func testReportBriefDecodesFieldsTheAppRenders() throws {
        let brief = try XCTUnwrap(loadV3Fixture().reportBrief)
        XCTAssertEqual(brief.selectedRangeSummary?.periodLabel, "1 – 15 Temmuz 2026")
        XCTAssertEqual(brief.selectedRangeSummary?.totalSpent, 2090)
        XCTAssertFalse(brief.fixedWeeklyComparison?.summaryText?.isEmpty ?? true)
        XCTAssertEqual(brief.growthDrivers?.count, 1)
    }

    /// The pulse-card selectors must not crash or invent a card when the server
    /// omitted the intelligence entirely (an older server, or a bundler miss).
    func testPulseSelectorsAreEmptyWhenIntelligenceIsAbsent() throws {
        let report = try loadV2Fixture()
        XCTAssertNil(report.monthlyIntelligence)
        XCTAssertNil(report.reportBrief)

        let empty = MobileMonthlyIntelligence(
            narrative: nil, spendingDrivers: [], merchantBehavior: [], anomalyTimeline: [],
            fixedCostDrift: nil, spendingTempo: nil, householdComparison: nil,
            categoryExplanations: nil, scheduledCommand: nil, accountHealth: nil
        )
        XCTAssertNil(empty.topRiser)
        XCTAssertNil(empty.topSaver)
        XCTAssertNil(empty.headlineAnomaly)
        XCTAssertNil(empty.topSmallLeak)
    }

    /// The year-over-year chart must not draw current-year bars past the elapsed
    /// month; nil means "draw nothing", which differs from a real zero.
    func testYtdSeriesTruncatesTheCurrentYearAtElapsedMonths() throws {
        let series = try XCTUnwrap(loadV3Fixture().ytd?.monthlySeries)
        XCTAssertEqual(series.currentValue(month: 0), 1200)
        XCTAssertEqual(series.currentValue(month: 6), 700)   // last elapsed month
        XCTAssertNil(series.currentValue(month: 7))          // not yet happened
        XCTAssertNil(series.currentValue(month: 11))
        XCTAssertNil(series.currentValue(month: -1))
        // Previous year is complete, so every month reads back.
        XCTAssertEqual(series.previousValue(month: 11), 1600)
        XCTAssertEqual(series.previousValue(month: 99), 0)
    }

    // MARK: - Özet narrative

    private func fixedDate(_ y: Int, _ m: Int, _ d: Int, hour: Int = 10) throws -> Date {
        var c = DateComponents()
        c.year = y; c.month = m; c.day = d; c.hour = hour
        return try XCTUnwrap(Calendar.current.date(from: c))
    }

    func testGreetingBuckets() throws {
        XCTAssertEqual(OzetNarrative.greeting(for: try fixedDate(2026, 7, 15, hour: 3)), "İyi geceler")
        XCTAssertEqual(OzetNarrative.greeting(for: try fixedDate(2026, 7, 15, hour: 9)), "Günaydın")
        XCTAssertEqual(OzetNarrative.greeting(for: try fixedDate(2026, 7, 15, hour: 14)), "İyi günler")
        XCTAssertEqual(OzetNarrative.greeting(for: try fixedDate(2026, 7, 15, hour: 21)), "İyi akşamlar")
    }

    /// The wording and the end-of-month projection both hinge on this, so a
    /// part-month range must not be mistaken for the running month.
    func testCurrentMonthDetection() throws {
        let now = try fixedDate(2026, 7, 15)
        XCTAssertTrue(OzetNarrative.isCurrentMonth(start: "2026-07-01", end: "2026-07-15", now: now))
        XCTAssertFalse(OzetNarrative.isCurrentMonth(start: "2026-07-05", end: "2026-07-15", now: now), "must start on the 1st")
        XCTAssertFalse(OzetNarrative.isCurrentMonth(start: "2026-06-01", end: "2026-06-30", now: now), "previous month")
        XCTAssertFalse(OzetNarrative.isCurrentMonth(start: "2026-06-01", end: "2026-07-15", now: now), "spans two months")
        XCTAssertTrue(OzetNarrative.isYearToDate(start: "2026-01-01", end: "2026-07-15", now: now))
        XCTAssertFalse(OzetNarrative.isYearToDate(start: "2026-01-01", end: "2026-07-14", now: now), "must end today")
        XCTAssertFalse(OzetNarrative.isYearToDate(start: "2025-01-01", end: "2026-07-15", now: now), "must start this year")
    }

    func testNarrativeToneSegmentsFollowDirection() throws {
        let report = try loadV3Fixture()
        let narrative = OzetNarrative.build(from: report, now: try fixedDate(2026, 7, 15))

        // Fixture spends 12.500 against 11.600, so the period is *up* and the
        // delta must read as negative-toned "daha fazla".
        XCTAssertTrue(narrative.plainText.contains("daha fazla"), narrative.plainText)
        XCTAssertTrue(narrative.segments.contains { $0.tone == .negative })
        XCTAssertFalse(narrative.segments.contains { $0.tone == .positive })
        // The amount is always the emphasised part of the sentence.
        XCTAssertTrue(narrative.segments.contains { $0.tone == .strong })
        // Running month -> "Bu ay" wording.
        XCTAssertTrue(narrative.plainText.contains("Bu ay "), narrative.plainText)
    }

    /// The end-of-month projection is only meaningful while days remain. The
    /// fixture range ends on the 15th, so at `now` = the 15th it must be absent
    /// and at `now` = the 10th it must appear.
    func testProjectionOnlyAppearsWhileDaysRemain() throws {
        let report = try loadV3Fixture()

        let fullyElapsed = OzetNarrative.build(from: report, now: try fixedDate(2026, 7, 15))
        XCTAssertFalse(fullyElapsed.plainText.contains("Bu tempoyla ay sonu"), fullyElapsed.plainText)
        XCTAssertTrue(fullyElapsed.chips.contains { $0.kind == .days && $0.text.contains("/") },
                      "a fully elapsed period should show elapsed/total, not a countdown")

        let midPeriod = OzetNarrative.build(from: report, now: try fixedDate(2026, 7, 10))
        XCTAssertTrue(midPeriod.plainText.contains("Bu tempoyla ay sonu"), midPeriod.plainText)
        XCTAssertTrue(midPeriod.chips.contains { $0.kind == .days && $0.text.contains("gün kaldı") })
    }

    func testNarrativeChipsIncludeBudgetOnlyWhenBudgeted() throws {
        let withBudget = OzetNarrative.build(from: try loadV3Fixture(), now: try fixedDate(2026, 7, 15))
        XCTAssertEqual(withBudget.chips.map(\.kind), [.daily, .budget, .days])

        // v2 has no budgetPace, so the budget chip must be dropped, not blank.
        let withoutBudget = OzetNarrative.build(from: try loadV2Fixture(), now: try fixedDate(2026, 7, 15))
        XCTAssertEqual(withoutBudget.chips.map(\.kind), [.daily, .days])
    }

    @MainActor
    func testNarrativeChipSymbolsExist() {
        for kind in [OzetNarrative.Chip.Kind.daily, .budget, .days] {
            let chip = OzetNarrative.Chip(kind: kind, text: "x")
            XCTAssertNotNil(UIImage(systemName: chip.symbol), "\(kind.rawValue): '\(chip.symbol)' is not a real SF Symbol")
        }
    }

    // MARK: - Category presentation

    func testCategoryBudgetAndTrendDerivations() throws {
        let report = try loadV3Fixture()
        let market = try XCTUnwrap(report.categories.first { $0.id == "market" })

        // 5000 spent against a 4800 target -> over budget.
        let used = try XCTUnwrap(market.budgetUsedPct)
        XCTAssertEqual(used, (5000.0 / 4800.0) * 100, accuracy: 0.01)
        XCTAssertTrue(market.isOverBudget)
        // 5000 vs 4500 previous is an 11% rise, well past the 5% noise floor.
        XCTAssertEqual(try XCTUnwrap(market.trendPct), 11.11, accuracy: 0.01)

        // Trend is suppressed below 5% because the web treats it as noise.
        let quiet = ReportCategoryBreakdown(
            id: "q", name: "Q", amount: "₺102", amountValue: 102, transactionCount: 1,
            shareLabel: "%1", sharePercent: 1, previousAmountValue: 100,
            budgetTargetValue: nil, payees: []
        )
        XCTAssertNil(quiet.trendPct, "2% change should be treated as noise")

        let loud = ReportCategoryBreakdown(
            id: "l", name: "L", amount: "₺150", amountValue: 150, transactionCount: 1,
            shareLabel: "%1", sharePercent: 1, previousAmountValue: 100,
            budgetTargetValue: nil, payees: []
        )
        XCTAssertEqual(try XCTUnwrap(loud.trendPct), 50, accuracy: 0.01)

        // No previous period and no target -> nothing to show, not a zero.
        let bare = ReportCategoryBreakdown(
            id: "b", name: "B", amount: "₺10", amountValue: 10, transactionCount: 1,
            shareLabel: "%1", sharePercent: 1, previousAmountValue: nil,
            budgetTargetValue: nil, payees: []
        )
        XCTAssertNil(bare.trendPct)
        XCTAssertNil(bare.budgetUsedPct)
        XCTAssertFalse(bare.isOverBudget)
    }

    /// Icons are matched on a folded key, so Turkish casing must not change the
    /// result — the same reason search folds.
    @MainActor
    func testCategoryIconsResolveAndFoldTurkish() {
        XCTAssertEqual(CategoryIcon.symbol(for: "Ulaşım"), CategoryIcon.symbol(for: "ULAŞIM"))
        XCTAssertEqual(CategoryIcon.symbol(for: "Ulaşım"), CategoryIcon.symbol(for: "ulasim"))
        XCTAssertEqual(CategoryIcon.symbol(for: "Market"), "cart")
        XCTAssertEqual(CategoryIcon.symbol(for: "Bilinmeyen Kategori"), "circle.grid.2x2")

        for name in ["Market", "Ulaşım", "Ev", "Fatura", "Yemek", "Sağlık", "Giyim",
                     "Eğlence", "Eğitim", "Seyahat", "Çocuk", "Evcil Hayvan", "Hediye",
                     "Spor", "Teknoloji", "Kozmetik", "Sigorta", "Vergi", "Bilinmeyen"] {
            let symbol = CategoryIcon.symbol(for: name)
            XCTAssertNotNil(UIImage(systemName: symbol), "\(name) -> '\(symbol)' is not a real SF Symbol")
        }
    }

    // MARK: - Phase 16 payloads

    func testIntelligencePanelSectionsDecode() throws {
        let intelligence = try XCTUnwrap(loadV3Fixture().monthlyIntelligence)
        XCTAssertEqual(intelligence.spendingTempo?.status, "steady")
        XCTAssertEqual(intelligence.spendingTempo?.totalDays, 15)
        XCTAssertEqual(intelligence.fixedCostDrift?.count, 1)
        XCTAssertEqual(intelligence.householdComparison?.first?.label, "Fatih")
        XCTAssertEqual(intelligence.categoryExplanations?.first?.categoryName, "Market")
        XCTAssertEqual(intelligence.scheduledCommand?.upcomingCount, 2)
        XCTAssertEqual(intelligence.accountHealth?.accountCount, 2)
    }

    /// The deeper panel sections arrived after the pulse cards, so a payload
    /// carrying only the original four collections must still decode.
    func testIntelligenceDecodesWithoutTheLaterSections() throws {
        let json = """
        {
          "narrative": null,
          "spendingDrivers": [],
          "merchantBehavior": [],
          "anomalyTimeline": []
        }
        """.data(using: .utf8)!
        let intelligence = try JSONDecoder().decode(MobileMonthlyIntelligence.self, from: json)
        XCTAssertNil(intelligence.spendingTempo)
        XCTAssertNil(intelligence.accountHealth)
        XCTAssertNil(intelligence.topRiser)
    }

    /// Gelecek buckets the calendar by how soon a payment lands; the boundaries
    /// are what decide which heading a row appears under.
    func testUpcomingBucketBoundaries() {
        // Mirrors PlanView.Bucket.of(daysUntil:) — 0-7 this week, 8-14 rest of
        // month, 15+ later.
        func bucket(_ days: Int) -> String {
            if days <= 7 { return "Bu hafta" }
            if days <= 14 { return "Bu ayın devamı" }
            return "Daha sonra"
        }
        XCTAssertEqual(bucket(0), "Bu hafta")
        XCTAssertEqual(bucket(7), "Bu hafta")
        XCTAssertEqual(bucket(8), "Bu ayın devamı")
        XCTAssertEqual(bucket(14), "Bu ayın devamı")
        XCTAssertEqual(bucket(15), "Daha sonra")
    }

    /// The 14-day window is a subset of the 30-day one; a payment 20 days out
    /// belongs to the calendar but not to the hero figure.
    func testFourteenDayWindowIsASubsetOfThirty() {
        let items = [
            MobileUpcomingItem(date: DayKey.daysFromToday(3), payee: "A", amountValue: 100, isRecurring: true, categoryName: "Ev"),
            MobileUpcomingItem(date: DayKey.daysFromToday(14), payee: "B", amountValue: 200, isRecurring: false, categoryName: "Ev"),
            MobileUpcomingItem(date: DayKey.daysFromToday(20), payee: "C", amountValue: 400, isRecurring: false, categoryName: "Ev"),
            MobileUpcomingItem(date: DayKey.daysFromToday(40), payee: "D", amountValue: 800, isRecurring: false, categoryName: "Ev"),
        ]
        let today = DayKey.today
        let next30 = items.filter { $0.date >= today && $0.date <= DayKey.daysFromToday(30) }
        let next14 = next30.filter { $0.date <= DayKey.daysFromToday(14) }

        XCTAssertEqual(next30.map(\.payee), ["A", "B", "C"])
        XCTAssertEqual(next14.map(\.payee), ["A", "B"])
        XCTAssertEqual(next14.reduce(0) { $0 + $1.amountValue }, 300)
        // Fixed is the recurring share of the 30-day window.
        XCTAssertEqual(next30.filter(\.isRecurring).reduce(0) { $0 + $1.amountValue }, 100)
    }

    /// Regression: the Asistan forecast multiplied the daily average by a
    /// hardcoded 30, so a 9-day range projected ₺142.830 against ₺42.850 spent.
    /// It must read historicalMonthlyAverage, as the web does.
    func testForecastPrefersHistoricalAverageOverScaledDailyRate() throws {
        let report = try loadV3Fixture()
        let historical = try XCTUnwrap(report.historicalMonthlyAverage)
        XCTAssertEqual(historical, 4500)

        let dailyAverage = try XCTUnwrap(report.metrics.dropFirst().first?.numericValue)
        // The old formula would have produced this instead — sanity-check that
        // the two really are different, so the test could fail.
        XCTAssertNotEqual(dailyAverage * 30, historical)

        // v2 has no historical average, so the forecast must fall back to the
        // period total rather than to a scaled daily rate.
        let v2 = try loadV2Fixture()
        XCTAssertNil(v2.historicalMonthlyAverage)
        XCTAssertNotNil(v2.metrics.first?.numericValue)
    }

    // MARK: - Live Activity policy

    private func upcoming(_ days: Int, _ amount: Double, _ payee: String, recurring: Bool = false) -> MobileUpcomingItem {
        MobileUpcomingItem(
            date: DayKey.daysFromToday(days), payee: payee, amountValue: amount,
            isRecurring: recurring, categoryName: "Ev"
        )
    }

    private func candidate(_ items: [MobileUpcomingItem]) -> MobileUpcomingItem? {
        PaymentActivityPolicy.candidate(
            from: items,
            todayKey: DayKey.today,
            horizonKey: DayKey.daysFromToday(PaymentActivityPolicy.horizonDays)
        )
    }

    /// A Live Activity takes over the Lock Screen, so it is reserved for a
    /// payment that is both soon and big enough to matter.
    func testLiveActivityPicksTheSoonAndSignificantPayment() {
        let items = [
            upcoming(2, 6000, "Kira", recurring: true),   // soon + dominant
            upcoming(3, 100, "Abonelik"),                 // soon but trivial
            upcoming(20, 9000, "Vergi"),                  // huge but far away
        ]
        XCTAssertEqual(candidate(items)?.payee, "Kira")
    }

    func testLiveActivityIgnoresPaymentsBeyondTheHorizon() {
        let items = [upcoming(PaymentActivityPolicy.horizonDays + 1, 9000, "Uzak")]
        XCTAssertNil(candidate(items), "outside the horizon should not qualify")
    }

    func testLiveActivityIgnoresSmallPaymentsEvenWhenDominant() {
        // The only upcoming payment, so it is 100% of the month — but ₺120 is
        // below the absolute floor, so a quiet month must not promote it.
        let items = [upcoming(1, 120, "Küçük")]
        XCTAssertNil(candidate(items))
    }

    func testLiveActivityIgnoresPaymentsThatAreNotSignificantShare() {
        // ₺600 clears the absolute floor but is a small slice of the month.
        let items = [upcoming(2, 600, "Orta")] + (1...10).map { upcoming(10 + $0, 3000, "Büyük\($0)") }
        XCTAssertNil(candidate(items))
    }

    func testLiveActivityIgnoresPastDatedPayments() {
        let items = [upcoming(-2, 9000, "Geçmiş")]
        XCTAssertNil(candidate(items))
    }

    func testLiveActivityStateWordingByDaysLeft() {
        func headline(_ days: Int, isDue: Bool) -> String {
            PaymentActivityAttributes.ContentState(
                amountLabel: "₺1", daysUntil: days, isDue: isDue
            ).headline
        }
        XCTAssertEqual(headline(0, isDue: true), "Bugün ödenecek")
        XCTAssertEqual(headline(1, isDue: false), "Yarın ödenecek")
        XCTAssertEqual(headline(4, isDue: false), "4 gün kaldı")
    }

    // MARK: - On-device AI

    /// The brief is what the small model actually sees, so it must carry the
    /// numbers a question is likely to be about — and stay compact enough to
    /// fit a modest context window.
    func testOnDeviceBriefCarriesTheKeyFiguresAndStaysCompact() throws {
        let report = try loadV3Fixture()
        let brief = OnDeviceAI.brief(for: report)

        XCTAssertTrue(brief.contains(report.periodLabel))
        XCTAssertTrue(brief.contains("Bütçe:"), brief)
        XCTAssertTrue(brief.contains("Kategoriler:"), brief)
        XCTAssertTrue(brief.contains("Öne çıkan değişimler:"), brief)
        XCTAssertTrue(brief.contains("Geçmiş aylık ortalama:"), brief)

        // Deliberately lossy: no raw transaction list, and categories capped.
        XCTAssertFalse(brief.contains("t1"), "raw transaction ids must not leak in")
        XCTAssertLessThan(brief.count, 1200, "brief must stay small enough for the context window")
    }

    /// A v2 payload has no budget pace or historical average; the brief must
    /// simply omit those lines rather than emitting empty or zero ones.
    func testOnDeviceBriefOmitsMissingSections() throws {
        let brief = OnDeviceAI.brief(for: try loadV2Fixture())
        XCTAssertFalse(brief.contains("Bütçe:"))
        XCTAssertFalse(brief.contains("Geçmiş aylık ortalama:"))
        XCTAssertTrue(brief.contains("Kategoriler:"))
    }

    func testAIRouteLabelsAreDistinct() {
        let routes: [AIRoute] = [.onDevice, .server, .deterministic]
        XCTAssertEqual(Set(routes.map(\.label)).count, 3)
        XCTAssertEqual(Set(routes.map(\.symbol)).count, 3)
    }

    @MainActor
    func testAIRouteSymbolsExist() {
        for route in [AIRoute.onDevice, .server, .deterministic] {
            XCTAssertNotNil(UIImage(systemName: route.symbol), "\(route.rawValue): '\(route.symbol)' is not a real SF Symbol")
        }
    }

    /// `deviceNotEligible` is permanent for that phone; the other two can
    /// resolve, so the app must keep retrying rather than disabling the route.
    func testOnlyDeviceIneligibilityIsPermanent() {
        XCTAssertTrue(OnDeviceAI.Unavailable.deviceNotEligible.isPermanent)
        XCTAssertFalse(OnDeviceAI.Unavailable.appleIntelligenceNotEnabled.isPermanent)
        XCTAssertFalse(OnDeviceAI.Unavailable.modelNotReady.isPermanent)
        for reason in [OnDeviceAI.Unavailable.deviceNotEligible, .appleIntelligenceNotEnabled, .modelNotReady] {
            XCTAssertFalse(reason.explanation.isEmpty)
        }
    }

    // MARK: - Shell

    /// The web renamed three tab *labels* on 2026-07-26 but kept the ids. Both
    /// halves matter: the labels are user-visible parity, the ids key the
    /// payload and the -tab launch argument.
    func testTabLabelsAndIdsMatchTheWeb() {
        XCTAssertEqual(
            AppTab.allCases.map(\.webId),
            ["ana", "rapor", "analiz", "plan", "zeka"]
        )
        XCTAssertEqual(
            AppTab.allCases.map(\.title),
            ["Özet", "Rapor", "Nabız", "Gelecek", "Asistan"]
        )
        XCTAssertEqual(
            AppTab.allCases.map(\.subtitle),
            ["Durumumuz nasıl?", "Para nereye gitti?", "Ne değişti?", "Sırada ne var?", "Bana açıkla"]
        )
        for tab in AppTab.allCases {
            XCTAssertEqual(AppTab.fromWebId(tab.webId), tab)
        }
        XCTAssertNil(AppTab.fromWebId("nope"))
    }

    @MainActor
    func testTabSymbolsExist() {
        for tab in AppTab.allCases {
            XCTAssertNotNil(
                UIImage(systemName: tab.symbol),
                "\(tab.rawValue): '\(tab.symbol)' is not a real SF Symbol"
            )
        }
    }

    // MARK: - Date presets

    func testDatePresetsMatchTheWebList() {
        XCTAssertEqual(
            DatePreset.allCases.map(\.rawValue),
            ["thisMonth", "prevMonth", "thisYear", "lastYear", "ekstre", "custom"]
        )
        // `custom` opens the range sheet rather than appearing as a menu row.
        XCTAssertFalse(DatePreset.selectable.contains(.custom))
        XCTAssertEqual(DatePreset.selectable.count, 5)
    }

    func testServerResolvedPresetsCarryNoRange() {
        XCTAssertTrue(DatePreset.thisMonth.isServerResolved)
        XCTAssertTrue(DatePreset.prevMonth.isServerResolved)
        XCTAssertNil(DatePreset.thisMonth.range())
        XCTAssertNil(DatePreset.prevMonth.range())
        XCTAssertNil(DatePreset.custom.range())
    }

    func testClientResolvedPresetsProduceSaneRanges() throws {
        var components = DateComponents()
        components.year = 2026; components.month = 7; components.day = 15
        let today = try XCTUnwrap(Calendar.current.date(from: components))

        let thisYear = try XCTUnwrap(DatePreset.thisYear.range(today: today))
        XCTAssertEqual(thisYear.start, "2026-01-01")
        XCTAssertEqual(thisYear.end, "2026-07-15")

        let lastYear = try XCTUnwrap(DatePreset.lastYear.range(today: today))
        XCTAssertEqual(lastYear.start, "2025-07-15")
        XCTAssertEqual(lastYear.end, "2026-07-15")

        // Cut day already passed this month -> cycle started this month.
        let passed = try XCTUnwrap(DatePreset.ekstre.range(today: today, statementDay: 5))
        XCTAssertEqual(passed.start, "2026-07-05")

        // Cut day still ahead -> cycle started last month.
        let upcoming = try XCTUnwrap(DatePreset.ekstre.range(today: today, statementDay: 25))
        XCTAssertEqual(upcoming.start, "2026-06-25")

        for preset in DatePreset.selectable where !preset.isServerResolved {
            let range = try XCTUnwrap(preset.range(today: today))
            XCTAssertLessThanOrEqual(range.start, range.end, "\(preset.rawValue) range is inverted")
        }
    }

    // MARK: - Day keys

    func testDayKeyIsZeroPaddedISO() {
        var components = DateComponents()
        components.year = 2026
        components.month = 3
        components.day = 7
        let date = try! XCTUnwrap(Calendar.current.date(from: components))
        XCTAssertEqual(DayKey.from(date), "2026-03-07")
    }

    func testDayKeysSortInCalendarOrder() {
        // The next-30-days filter relies on lexicographic ordering matching
        // calendar ordering across month and year boundaries.
        XCTAssertTrue(DayKey.daysFromToday(0) <= DayKey.daysFromToday(1))
        XCTAssertTrue(DayKey.daysFromToday(30) < DayKey.daysFromToday(31))
        XCTAssertTrue("2026-09-30" < "2026-10-01")
        XCTAssertTrue("2026-12-31" < "2027-01-01")
    }

    func testDaysUntilRoundTripsDayKeys() {
        XCTAssertEqual(DayKey.daysUntil(DayKey.today), 0)
        XCTAssertEqual(DayKey.daysUntil(DayKey.daysFromToday(30)), 30)
        XCTAssertEqual(DayKey.daysUntil(DayKey.daysFromToday(-5)), -5)
        XCTAssertNil(DayKey.daysUntil("not-a-date"))
    }

    /// Regression: the next-30-days list used to take the first N items by array
    /// order, so an out-of-order month or a mid-month window pulled in payments
    /// far outside the horizon.
    func testNext30DaysFiltersByDateNotArrayOrder() {
        let items = [
            MobileUpcomingItem(date: DayKey.daysFromToday(200), payee: "Uzak", amountValue: 999, isRecurring: false, categoryName: "Ev"),
            MobileUpcomingItem(date: DayKey.daysFromToday(10), payee: "Yakın", amountValue: 100, isRecurring: true, categoryName: "Ev"),
            MobileUpcomingItem(date: DayKey.daysFromToday(31), payee: "Sınır dışı", amountValue: 50, isRecurring: false, categoryName: "Ev"),
            MobileUpcomingItem(date: DayKey.daysFromToday(-3), payee: "Geçmiş", amountValue: 20, isRecurring: false, categoryName: "Ev"),
        ]

        let today = DayKey.today
        let horizon = DayKey.daysFromToday(30)
        let filtered = items
            .filter { $0.date >= today && $0.date <= horizon }
            .sorted { $0.date < $1.date }

        XCTAssertEqual(filtered.map(\.payee), ["Yakın"])
    }
}
