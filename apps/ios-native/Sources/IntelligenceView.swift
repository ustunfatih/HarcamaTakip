import SwiftUI

private struct QAPair: Identifiable, Equatable {
    let id = UUID()
    let question: String
    let answer: String
    let isFallback: Bool
}

/// Zeka tab — insights + AI Q&A. Mirrors the web MobileZekaTab: a "how's it
/// going" hero, four computed insight cards, and an ask-your-report box with
/// history, copy/share, and a deterministic fallback when the AI is down.
struct IntelligenceView: View {
    @Environment(AppStore.self) private var store
    @State private var question = ""
    @State private var isAsking = false
    @State private var history: [QAPair] = []
    @FocusState private var questionFocused: Bool

    private var report: MobileReportBootstrap? { store.report }

    // MARK: derived signals (mirror the web math)
    private var comparisonDelta: Double {
        if let delta = report?.comparison?.deltaAmount { return delta }
        let current = report?.comparison?.currentTotalValue ?? 0
        let previous = report?.comparison?.previousTotalValue ?? 0
        return current - previous
    }
    private var budgetOverrun: Double { report?.budgetRisk?.overrunTotalValue ?? 0 }
    private var forecast: Double {
        let daily = report?.metrics.dropFirst().first?.numericValue ?? 0
        if daily > 0 { return daily * 30 }
        return report?.metrics.first?.numericValue ?? 0
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                header
                heroCard
                insightCards
                askCard
                ForEach(history) { pair in
                    answerCard(pair)
                }
            }
            .padding(18)
        }
        .safeAreaPadding(.bottom, 84)
        .background(store.selectedTheme.background.ignoresSafeArea())
        .navigationTitle("Zeka")
        .toolbarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button("Klavye", systemImage: "keyboard.chevron.compact.down") {
                    questionFocused = false
                }
                .accessibilityLabel("Klavyeyi kapat")
            }
        }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("ZEKA").font(.caption.weight(.bold)).foregroundStyle(store.selectedTheme.accent)
            Text("Raporu yorumla").font(.largeTitle.weight(.black))
            Text("Türkçe özet ve soru-cevap").font(.subheadline).foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.top, 4)
    }

    private var heroCard: some View {
        GlassSurface(tint: store.selectedTheme.accent.opacity(0.12)) {
            VStack(alignment: .leading, spacing: 14) {
                HStack(spacing: 8) {
                    Image(systemName: "message.badge.filled.fill")
                    Text("Bu ay nasıl gidiyor?").font(.subheadline.weight(.bold))
                }
                .foregroundStyle(store.selectedTheme.accent)

                Text(heroSentence)
                    .font(.title3.weight(.bold))
                    .fixedSize(horizontal: false, vertical: true)

                Divider()
                HStack {
                    heroStat("KAZANÇ", max(0, -comparisonDelta))
                    Spacer()
                    heroStat("AŞIM", budgetOverrun)
                    Spacer()
                    heroStat("TAHMİN", forecast)
                }
            }
        }
    }

    private var heroSentence: String {
        let magnitude = Money.format(abs(comparisonDelta))
        let direction = comparisonDelta <= 0 ? "daha az" : "daha fazla"
        let budgetNote = budgetOverrun > 0 ? "Bütçe aşımı izlenmeli." : "Bütçe dengesi korunuyor."
        return "Geçen aya göre \(magnitude) \(direction) harcadın. \(budgetNote)"
    }

    private func heroStat(_ label: String, _ value: Double) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label).font(.caption2.weight(.bold)).foregroundStyle(.secondary)
            Text(Money.abbreviated(value)).font(.subheadline.weight(.heavy)).monospacedDigit()
        }
    }

    private var insightCards: some View {
        VStack(spacing: 10) {
            insightRow(
                tag: "DÖNEM", icon: "arrow.left.arrow.right",
                title: comparisonDelta < 0 ? "Geçen aya göre daha dengeli" : "Tasarruf fırsatı oluşuyor",
                body: "\(Money.format(abs(comparisonDelta))) seviyesinde dönem farkı görünüyor."
            )
            insightRow(
                tag: "BÜTÇE", icon: "gauge.with.dots.needle.67percent",
                title: budgetOverrun > 0 ? "Bütçe aşımı var" : "Bütçe dengede",
                body: budgetOverrun > 0 ? "Aşılan bütçe toplamı \(Money.format(budgetOverrun)) civarında." : "Şimdilik belirgin bir aşım görünmüyor."
            )
            insightRow(
                tag: "DESEN", icon: "waveform.path.ecg",
                title: "Harcama deseni",
                body: report?.weekdayRhythm?.busiestDayLabel ?? "Haftalık ritim birkaç güne yoğunlaşıyor."
            )
            insightRow(
                tag: "TAHMİN", icon: "target",
                title: "Ay sonu tahmini",
                body: "\(Money.format(forecast)) seviyesinde kapanış tahmini öne çıkıyor."
            )
        }
    }

    private func insightRow(tag: String, icon: String, title: String, body: String) -> some View {
        HStack(alignment: .top, spacing: 12) {
            Image(systemName: icon)
                .font(.subheadline.weight(.bold))
                .foregroundStyle(store.selectedTheme.accent)
                .frame(width: 34, height: 34)
                .background(store.selectedTheme.accent.opacity(0.14), in: RoundedRectangle(cornerRadius: 11, style: .continuous))
            VStack(alignment: .leading, spacing: 3) {
                Text(tag).font(.system(size: 9, weight: .heavy)).tracking(0.6).foregroundStyle(store.selectedTheme.accent)
                Text(title).font(.subheadline.weight(.bold)).foregroundStyle(store.selectedTheme.sheetTextPrimary)
                Text(body).font(.caption).foregroundStyle(store.selectedTheme.sheetTextSecondary)
            }
            Spacer(minLength: 0)
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(store.selectedTheme.sheetBackground, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    }

    private var askCard: some View {
        GlassSurface(tint: store.selectedTheme.accent.opacity(0.1)) {
            VStack(alignment: .leading, spacing: 12) {
                Text("Raporuna sor").font(.headline.weight(.bold))
                TextField("Örneğin: En çok nerede arttı?", text: $question, axis: .vertical)
                    .textFieldStyle(.roundedBorder)
                    .focused($questionFocused)
                    .submitLabel(.send)
                    .onSubmit { submitQuestion() }
                Button {
                    submitQuestion()
                } label: {
                    if isAsking {
                        HStack(spacing: 8) { ProgressView(); Text("Yanıt hazırlanıyor…") }
                    } else {
                        Label("Yanıt hazırla", systemImage: "arrow.up.circle.fill")
                    }
                }
                .buttonStyle(.borderedProminent)
                .disabled(isAsking || question.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                Text("AI çalışmadığında deterministik rapor özeti gösterilir.")
                    .font(.caption2).foregroundStyle(.secondary)
            }
        }
    }

    private func answerCard(_ pair: QAPair) -> some View {
        GlassSurface {
            VStack(alignment: .leading, spacing: 8) {
                Text(pair.question).font(.subheadline.weight(.bold))
                Text(pair.answer)
                    .font(.body)
                    .foregroundStyle(store.selectedTheme.textPrimary)
                    .textSelection(.enabled)
                HStack(spacing: 14) {
                    if pair.isFallback {
                        Label("Deterministik özet", systemImage: "cpu")
                            .font(.caption2).foregroundStyle(.secondary)
                    }
                    Spacer()
                    Button { UIPasteboard.general.string = pair.answer } label: {
                        Image(systemName: "doc.on.doc")
                    }
                    .accessibilityLabel("Yanıtı kopyala")
                    ShareLink(item: pair.answer) { Image(systemName: "square.and.arrow.up") }
                        .accessibilityLabel("Yanıtı paylaş")
                }
                .font(.subheadline)
            }
        }
    }

    private func submitQuestion() {
        let trimmed = question.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, !isAsking else { return }
        questionFocused = false
        isAsking = true
        Task {
            defer { isAsking = false }
            do {
                let answer = try await store.askAI(trimmed)
                prepend(QAPair(question: trimmed, answer: answer, isFallback: false))
            } catch {
                // Never show an empty/error-only state — fall back to a local summary.
                prepend(QAPair(question: trimmed, answer: deterministicSummary(), isFallback: true))
            }
            question = ""
        }
    }

    private func prepend(_ pair: QAPair) {
        history.insert(pair, at: 0)
        if history.count > 20 { history.removeLast(history.count - 20) }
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
