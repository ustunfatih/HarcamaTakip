import SwiftUI

private struct QAPair: Identifiable, Equatable {
    let id = UUID()
    let question: String
    let answer: String
    /// Which tier produced this answer, so the UI can say where it came from.
    let route: AIRoute
}

/// Zeka tab — insights + AI Q&A. Mirrors the web MobileZekaTab: a "how's it
/// going" hero, four computed insight cards, and an ask-your-report box with
/// history, copy/share, and a deterministic fallback when the AI is down.
struct IntelligenceView: View {
    @Environment(AppStore.self) private var store
    @Environment(\.themeContext) private var theme
    @State private var question = ""
    @State private var isAsking = false
    @State private var history: [QAPair] = []
    @FocusState private var questionFocused: Bool

    private var report: MobileReportBootstrap? { store.report }

    // MARK: derived signals (mirror the web math)
    private var comparisonCurrent: Double? { report?.comparison?.currentTotalValue }
    private var comparisonPrevious: Double? { report?.comparison?.previousTotalValue }
    private var comparisonDelta: Double? {
        if let delta = report?.comparison?.deltaAmount { return delta }
        guard let current = comparisonCurrent, let previous = comparisonPrevious else { return nil }
        return current - previous
    }
    private var budgetPace: MobileBudgetPace? { report?.budgetPace }
    private var budgetRisk: MobileBudgetRisk? { report?.budgetRisk }
    private var historicalMonthlyAverage: Double? {
        guard let average = report?.historicalMonthlyAverage, average > 0 else { return nil }
        return average
    }
    private var hasHeroStats: Bool {
        comparisonDelta != nil || budgetPace != nil || budgetRisk != nil || historicalMonthlyAverage != nil
    }

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 12) {
                    heroCard
                    insightCards
                    ForEach(history) { pair in
                        ChatExchange(pair: pair).id(pair.id)
                    }
                    if isAsking {
                        HStack(spacing: 8) {
                            ProgressView()
                            Text("Yanıt hazırlanıyor…")
                                .font(theme.typography.body(12, .semibold))
                                .foregroundStyle(theme.ink3)
                        }
                        .id(Self.composerAnchor)
                    }
                }
                .padding(.horizontal, 16)
                .padding(.bottom, 12)
            }
            .onChange(of: history.count) { _, _ in
                guard let last = history.last else { return }
                withAnimation(.snappy) { proxy.scrollTo(last.id, anchor: .bottom) }
            }
        }
        .background(theme.bg.ignoresSafeArea())
        // The composer rides above the keyboard and the tab bar rather than
        // scrolling away with the content — the web pins it the same way.
        .safeAreaBar(edge: .bottom) {
            AsistanComposer(
                text: $question,
                isAsking: isAsking,
                suggestions: history.isEmpty && !isAsking ? Self.suggestions : [],
                onSubmit: submitQuestion,
                onPick: { suggestion in
                    question = suggestion
                    submitQuestion()
                }
            )
            .focused($questionFocused)
        }
    }

    private static let composerAnchor = "composer"

    /// The four starter questions the web offers on an empty conversation.
    private static let suggestions = [
        "Neden bu ay daha fazla harcadım?",
        "Nerede tasarruf edebilirim?",
        "Bütçe içinde kalacak mıyım?",
        "Yaklaşan ödemelerim neler?",
    ]


    private var heroCard: some View {
        GlassSurface(tint: theme.accent.opacity(0.12)) {
            VStack(alignment: .leading, spacing: 14) {
                HStack(spacing: 8) {
                    Image(systemName: "message.badge.filled.fill")
                    Text("Bu ay nasıl gidiyor?").font(.subheadline.weight(.bold))
                }
                .foregroundStyle(theme.accent)

                Text(heroSentence)
                    .font(.title3.weight(.bold))
                    .fixedSize(horizontal: false, vertical: true)

                Divider()
                if hasHeroStats {
                    HStack {
                        if let comparisonDelta { heroStat("DÖNEM FARKI", abs(comparisonDelta)) }
                        Spacer(minLength: 8)
                        if let budgetPace { heroStat("BÜTÇE KULLANIMI", budgetPace.usedPct, percent: true) }
                        Spacer(minLength: 8)
                        if let budgetRisk { heroStat("BÜTÇE AŞIMI", budgetRisk.overrunTotalValue) }
                        Spacer(minLength: 8)
                        if let historicalMonthlyAverage { heroStat("GEÇMİŞ AY ORT.", historicalMonthlyAverage) }
                    }
                }
            }
        }
    }

    private var heroSentence: String {
        let comparisonText: String
        if let current = comparisonCurrent, let previous = comparisonPrevious, current == 0, previous == 0 {
            comparisonText = "İki karşılaştırma döneminde de gider kaydı yok."
        } else if let delta = comparisonDelta {
            let direction = delta > 0 ? "daha fazla" : delta < 0 ? "daha az" : "aynı seviyede"
            comparisonText = delta == 0
                ? "Önceki eş döneme göre aynı seviyede harcama var."
                : "Önceki eş döneme göre \(Money.format(abs(delta))) \(direction) harcama var."
        } else {
            comparisonText = "Karşılaştırılabilir dönem verisi bulunmuyor."
        }

        let budgetText: String
        if let budgetPace {
            budgetText = "Bütçenin %\(Int(budgetPace.usedPct.rounded()))'i kullanıldı; dönem süresinin %\(Int(budgetPace.pacePct.rounded()))'i geçti."
        } else if let budgetRisk {
            budgetText = "\(budgetRisk.count) bütçe kategorisinde toplam \(Money.format(budgetRisk.overrunTotalValue)) aşım ölçüldü."
        } else {
            budgetText = "Bütçe karşılaştırması için veri bulunmuyor."
        }
        return "\(comparisonText) \(budgetText)"
    }

    private func heroStat(_ label: String, _ value: Double, percent: Bool = false) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label).font(.caption2.weight(.bold)).foregroundStyle(.secondary)
            Text(percent ? "%\(Int(value.rounded()))" : Money.abbreviated(value))
                .font(.subheadline.weight(.heavy))
                .monospacedDigit()
        }
    }

    private var insightCards: some View {
        VStack(spacing: 10) {
            insightRow(
                tag: "DÖNEM", icon: "arrow.left.arrow.right",
                title: comparisonDelta.map { $0 > 0 ? "Artış ölçüldü" : $0 < 0 ? "Azalış ölçüldü" : "Değişim yok" } ?? "Karşılaştırma verisi yok",
                body: comparisonDelta.map { delta in
                    delta == 0
                        ? "Önceki eş döneme göre toplam harcama aynı seviyede."
                        : "Önceki eş döneme göre \(Money.format(abs(delta))) \(delta > 0 ? "daha fazla" : "daha az") harcama ölçüldü."
                } ?? "Bu dönem için karşılaştırılabilir gider verisi bulunmuyor."
            )
            insightRow(
                tag: "BÜTÇE", icon: "gauge.with.dots.needle.67percent",
                title: budgetPace?.isAhead == true ? "Harcama temposu bütçe temposunun üzerinde" : budgetPace != nil ? "Harcama temposu bütçe temposunda veya altında" : budgetRisk != nil ? "Bütçe kategorilerinde aşım ölçüldü" : "Bütçe verisi yok",
                body: budgetPace.map { "Bütçenin %\(Int($0.usedPct.rounded()))'i kullanıldı; dönemin %\(Int($0.pacePct.rounded()))'i geçti." }
                    ?? budgetRisk.map { "\($0.count) kategoride toplam \(Money.format($0.overrunTotalValue)) aşım ölçüldü." }
                    ?? "Bütçe durumu için bu raporda kullanılabilir hedef bulunmuyor."
            )
            insightRow(
                tag: "DESEN", icon: "waveform.path.ecg",
                title: "Harcama deseni",
                body: report?.weekdayRhythm?.busiestDayLabel ?? "Hafta içi günlere göre harcama verisi bulunmuyor."
            )
            insightRow(
                tag: "GEÇMİŞ", icon: "chart.bar",
                title: historicalMonthlyAverage != nil ? "Son tam ayların ortalaması" : "Geçmiş ay verisi yok",
                body: historicalMonthlyAverage.map { "Raporlanan geçmiş tam ayların ortalaması \(Money.format($0)); bu seçili dönemin ay sonu tahmini değildir." }
                    ?? "Ay sonu tahmini üretmek için karşılaştırılabilir geçmiş tam ay verisi bulunmuyor."
            )
        }
    }

    private func insightRow(tag: String, icon: String, title: String, body: String) -> some View {
        HStack(alignment: .top, spacing: 12) {
            Image(systemName: icon)
                .font(.subheadline.weight(.bold))
                .foregroundStyle(theme.accent)
                .frame(width: 34, height: 34)
                .background(theme.accent.opacity(0.14), in: RoundedRectangle(cornerRadius: 11, style: .continuous))
            VStack(alignment: .leading, spacing: 3) {
                Text(tag).font(.system(size: 9, weight: .heavy)).tracking(0.6).foregroundStyle(theme.accent)
                Text(title).font(.subheadline.weight(.bold)).foregroundStyle(theme.ink1)
                Text(body).font(.caption).foregroundStyle(theme.ink3)
            }
            Spacer(minLength: 0)
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(theme.surface, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    }



    private func submitQuestion() {
        let trimmed = question.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, !isAsking else { return }
        questionFocused = false
        isAsking = true
        Task {
            defer { isAsking = false }
            let (answer, route) = await resolveAnswer(for: trimmed)
            append(QAPair(question: trimmed, answer: answer, route: route))
            question = ""
        }
    }

    /// Appends rather than prepends: a conversation reads top-to-bottom, with
    /// the newest exchange nearest the composer.
    private func append(_ pair: QAPair) {
        history.append(pair)
        if history.count > 20 { history.removeFirst(history.count - 20) }
    }

    /// Three tiers, in order of preference: on-device first because it is
    /// private, free and works offline; the server when the device cannot run
    /// the model or the question needs a bigger one; the local summary last so
    /// an answer always appears.
    private func resolveAnswer(for question: String) async -> (String, AIRoute) {
        if let report, OnDeviceAI.status.isAvailable {
            if let answer = try? await OnDeviceAI.answer(question: question, report: report) {
                return (answer, .onDevice)
            }
            // Fall through rather than surfacing the failure: the server may
            // well answer a question the small model declined.
        }

        if let answer = try? await store.askAI(question) {
            return (answer, .server)
        }

        return (deterministicSummary(), .deterministic)
    }

    private func deterministicSummary() -> String {
        let total = report?.metrics.first?.value ?? "bu dönem"
        let direction = comparisonDelta <= 0 ? "daha az" : "daha fazla"
        var lines = ["Bu dönemde \(total) harcadın; önceki döneme göre \(Money.format(abs(comparisonDelta))) \(direction)."]
        if let top = report?.categories.first {
            lines.append("En büyük kategori \(top.name) (\(top.amount)).")
        }
        if let mover = report?.movers?.first {
            let word = mover.direction == "up" ? "arttı" : "azaldı"
            lines.append("\(mover.name) kaleminde \(Money.format(abs(mover.changeAmountValue))) \(word).")
        }
        if budgetOverrun > 0 {
            lines.append("Bütçe aşımı toplamı yaklaşık \(Money.format(budgetOverrun)).")
        }
        return lines.joined(separator: " ")
    }
}

/// One question/answer exchange as chat bubbles: the question right-aligned in
/// the accent, the answer left-aligned on a surface. Mirrors the web's Q&A
/// history, which reads as a conversation rather than a stack of cards.
private struct ChatExchange: View {
    @Environment(\.themeContext) private var theme
    let pair: QAPair

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Spacer(minLength: 40)
                Text(pair.question)
                    .font(theme.typography.body(13, .semibold))
                    .foregroundStyle(.white)
                    .padding(.horizontal, 14)
                    .padding(.vertical, 10)
                    .background(theme.accent, in: BubbleShape(isFromUser: true))
            }

            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 5) {
                    Image(systemName: "sparkles")
                    Text("Asistan")
                }
                .font(theme.typography.body(11, .bold))
                .foregroundStyle(theme.accent)

                Text(pair.answer)
                    .font(theme.typography.body(14))
                    .foregroundStyle(theme.ink2)
                    .fixedSize(horizontal: false, vertical: true)
                    .textSelection(.enabled)

                HStack(spacing: 14) {
                    // Say plainly where the answer came from: on-device, the
                    // server, or a locally composed summary.
                    Label(pair.route.label, systemImage: pair.route.symbol)
                        .font(theme.typography.body(10, .semibold))
                        .foregroundStyle(pair.route == .onDevice ? theme.pos : theme.ink3)
                    Spacer(minLength: 0)
                    Button {
                        UIPasteboard.general.string = pair.answer
                        Haptics.selection()
                    } label: {
                        Image(systemName: "doc.on.doc")
                    }
                    .accessibilityLabel("Yanıtı kopyala")
                    ShareLink(item: pair.answer) { Image(systemName: "square.and.arrow.up") }
                        .accessibilityLabel("Yanıtı paylaş")
                }
                .font(.subheadline)
                .foregroundStyle(theme.ink3)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(14)
            .background(theme.surface, in: BubbleShape(isFromUser: false))
            .padding(.trailing, 24)
        }
    }
}

/// A bubble with three round corners and one squared off toward its speaker.
private struct BubbleShape: Shape {
    let isFromUser: Bool

    func path(in rect: CGRect) -> Path {
        UnevenRoundedRectangle(
            topLeadingRadius: isFromUser ? 16 : 4,
            bottomLeadingRadius: 16,
            bottomTrailingRadius: 16,
            topTrailingRadius: isFromUser ? 4 : 16,
            style: .continuous
        )
        .path(in: rect)
    }
}

/// The pinned composer with its starter-question chips.
private struct AsistanComposer: View {
    @Environment(\.themeContext) private var theme
    @Binding var text: String
    let isAsking: Bool
    let suggestions: [String]
    let onSubmit: () -> Void
    let onPick: (String) -> Void

    private var canSend: Bool {
        !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && !isAsking
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            if !suggestions.isEmpty {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(suggestions, id: \.self) { suggestion in
                            Button { onPick(suggestion) } label: {
                                Text(suggestion)
                                    .font(theme.typography.body(12, .semibold))
                                    .foregroundStyle(theme.ink2)
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 8)
                                    .background(theme.surface, in: Capsule())
                                    .overlay(Capsule().strokeBorder(theme.hairline, lineWidth: 1))
                            }
                            .buttonStyle(.plain)
                        }
                    }
                    .padding(.horizontal, 16)
                }
                .scrollClipDisabled()
            }

            HStack(spacing: 8) {
                TextField("Raporuna sor…", text: $text, axis: .vertical)
                    .font(theme.typography.body(15))
                    .foregroundStyle(theme.ink1)
                    .tint(theme.accent)
                    .lineLimit(1...4)
                    .submitLabel(.send)
                    .onSubmit(onSubmit)
                    .padding(.horizontal, 14)
                    .padding(.vertical, 10)
                    .background(theme.surface, in: Capsule())
                    .overlay(Capsule().strokeBorder(theme.hairline, lineWidth: 1))

                Button(action: onSubmit) {
                    Image(systemName: "arrow.up")
                        .font(.headline.weight(.bold))
                        .foregroundStyle(canSend ? .white : theme.ink3)
                        .frame(width: 40, height: 40)
                        .background(canSend ? theme.accent : theme.sunken, in: Circle())
                }
                .disabled(!canSend)
                .accessibilityLabel("Soruyu gönder")
            }
            .padding(.horizontal, 16)
        }
        .padding(.vertical, 10)
        .background(.bar)
    }
}
