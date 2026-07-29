import SwiftUI

/// Motion vocabulary. Mirrors the `ledger-*` keyframes in `index.css`, but
/// implemented with the native equivalents rather than transliterated — several
/// are strictly better here (see `REDESIGN-PLAN.md` §7.3).
///
/// Every animation respects Reduce Motion: `Motion` returns `nil` when the
/// accessibility setting is on, and `nil` animations are no-ops in SwiftUI, so
/// call sites need no branching.
enum Motion {
    /// `ledger-rise` — 360ms section entrance.
    static let rise = Animation.easeOut(duration: 0.36)
    /// `ledger-bar-in` — springy bar grow from the baseline.
    static let barIn = Animation.spring(response: 0.5, dampingFraction: 0.68)
    /// `ledger-width-in` — progress fill from the leading edge.
    static let widthIn = Animation.timingCurve(0.3, 1, 0.4, 1, duration: 0.6)
    /// `ledger-draw-line` — chart stroke draw-on.
    static let drawLine = Animation.easeOut(duration: 0.9).delay(0.12)
    /// Tab / selection changes.
    static let snappy = Animation.snappy(duration: 0.34)
    /// `useCountUp` — numerals easing to a new value.
    static let countUp = Animation.easeOut(duration: 0.55)

    /// Staggered entrance delay, capped so long lists do not crawl.
    static func stagger(_ index: Int, step: Double = 0.035, cap: Double = 0.28) -> Double {
        min(Double(index) * step, cap)
    }
}

/// Reads Reduce Motion once and hands back animations that collapse to `nil`
/// when it is on.
struct MotionGate {
    let reduceMotion: Bool

    func callAsFunction(_ animation: Animation) -> Animation? {
        reduceMotion ? nil : animation
    }

    func delay(_ seconds: Double) -> Double {
        reduceMotion ? 0 : seconds
    }
}

private struct MotionGateKey: EnvironmentKey {
    static let defaultValue = MotionGate(reduceMotion: false)
}

extension EnvironmentValues {
    var motion: MotionGate {
        get { self[MotionGateKey.self] }
        set { self[MotionGateKey.self] = newValue }
    }
}

extension View {
    /// Publishes a `MotionGate` derived from the current accessibility setting.
    func motionGate() -> some View {
        modifier(MotionGateModifier())
    }
}

private struct MotionGateModifier: ViewModifier {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        content.environment(\.motion, MotionGate(reduceMotion: reduceMotion))
    }
}

// MARK: - Entrance

/// `ledger-rise`. Applies once when the view appears, with an optional stagger.
struct LedgerRise: ViewModifier {
    @Environment(\.motion) private var motion
    let index: Int
    @State private var shown = false

    func body(content: Content) -> some View {
        content
            .opacity(shown ? 1 : 0)
            .offset(y: shown ? 0 : 10)
            .onAppear {
                guard !shown else { return }
                withAnimation(motion(Motion.rise.delay(motion.delay(Motion.stagger(index))))) {
                    shown = true
                }
            }
    }
}

extension View {
    func ledgerRise(index: Int = 0) -> some View {
        modifier(LedgerRise(index: index))
    }
}

// MARK: - Counting numerals

/// The native answer to `useCountUp`. `.contentTransition(.numericText())`
/// rolls each digit independently rather than interpolating the whole number,
/// so it reads as an odometer — and it is less code than the web version.
struct CountingText<Format: FormatStyle>: View where Format.FormatInput == Double, Format.FormatOutput == String {
    @Environment(\.motion) private var motion
    let value: Double
    let format: Format
    @State private var shown: Double = 0

    init(_ value: Double, format: Format) {
        self.value = value
        self.format = format
    }

    var body: some View {
        Text(format.format(shown))
            .contentTransition(.numericText(value: shown))
            .onAppear { animate(to: value) }
            .onChange(of: value) { _, next in animate(to: next) }
    }

    private func animate(to next: Double) {
        withAnimation(motion(Motion.countUp)) { shown = next }
    }
}

/// Money variant, since that is what almost every counter shows.
struct CountingMoney: View {
    @Environment(\.motion) private var motion
    let value: Double
    @State private var shown: Double = 0

    var body: some View {
        Text(Money.format(shown))
            .contentTransition(.numericText(value: shown))
            .onAppear { animate(to: value) }
            .onChange(of: value) { _, next in animate(to: next) }
    }

    private func animate(to next: Double) {
        withAnimation(motion(Motion.countUp)) { shown = next }
    }
}
