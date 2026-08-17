import AVFoundation
import Foundation

/// Small, opt-out UI cues backed by the CC0 UI SFX minimal pack.
/// The ambient audio session respects the device's silent-mode choice.
@MainActor
final class SoundEffects {
    enum Cue: String, Hashable {
        case select
        case toggleOn = "toggle-on"
        case toggleOff = "toggle-off"
        case success
        case error
        case open
        case close
    }

    static let shared = SoundEffects()

    private let volume: Float = 0.22
    private var players: [Cue: AVAudioPlayer] = [:]
    private var hasConfiguredAudioSession = false
    private(set) var isEnabled = UserDefaults.standard.object(forKey: "soundEnabled") as? Bool ?? true

    func setEnabled(_ enabled: Bool) {
        isEnabled = enabled
        UserDefaults.standard.set(enabled, forKey: "soundEnabled")
        if !enabled {
            players.values.forEach { $0.stop() }
        }
    }

    func play(_ cue: Cue) {
        guard isEnabled else { return }
        configureAudioSession()

        let player: AVAudioPlayer
        if let existing = players[cue] {
            player = existing
        } else {
            guard let url = Bundle.main.url(forResource: cue.rawValue, withExtension: "mp3", subdirectory: "Sounds"),
                  let created = try? AVAudioPlayer(contentsOf: url) else { return }
            created.volume = volume
            created.prepareToPlay()
            players[cue] = created
            player = created
        }

        player.currentTime = 0
        player.volume = volume
        player.play()
    }

    private func configureAudioSession() {
        guard !hasConfiguredAudioSession else { return }
        do {
            try AVAudioSession.sharedInstance().setCategory(.ambient, options: [.mixWithOthers])
            try AVAudioSession.sharedInstance().setActive(true, options: [.notifyOthersOnDeactivation])
            hasConfiguredAudioSession = true
        } catch {
            // A failed audio session should never block the visible interaction.
        }
    }
}
