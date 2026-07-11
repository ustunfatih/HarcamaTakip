import Foundation

struct APIConfiguration: Sendable {
    let baseURLString: String

    static let productionBaseURLString = "https://butce.ustunfatih.com"

    static func fromBundle() -> APIConfiguration {
        let configured = Bundle.main.object(forInfoDictionaryKey: "API_BASE_URL") as? String
        return APIConfiguration(
            baseURLString: configured?.isEmpty == false ? configured! : productionBaseURLString
        )
    }
}

struct MobileReportFilters: Sendable, Equatable {
    var budgetId: String?
    var accountId: String?
    var flag: String?
    var datePreset: String?
    var start: String?
    var end: String?
}

enum APIClientError: LocalizedError {
    case missingBaseURL
    case invalidURL
    case network(String)
    case http(status: Int, message: String)
    case invalidResponse

    var errorDescription: String? {
        switch self {
        case .missingBaseURL: return "Sunucu adresi yapılandırılmamış."
        case .invalidURL: return "Sunucu adresi geçersiz."
        case .network(let message): return message
        case .http(_, let message): return message
        case .invalidResponse: return "Sunucudan beklenmeyen bir yanıt geldi."
        }
    }
}

final class APIClient: @unchecked Sendable {
    let configuration: APIConfiguration
    private let session: URLSession

    init(configuration: APIConfiguration, session: URLSession = .shared) {
        self.configuration = configuration
        self.session = session
    }

    func getSession(token: String) async throws -> MobileSession {
        try await request(path: "/api/mobile/v1/me", token: token)
    }

    func getReportBootstrap(token: String, filters: MobileReportFilters = .init(budgetId: nil, accountId: nil, flag: nil, datePreset: nil, start: nil, end: nil)) async throws -> MobileReportBootstrap {
        var components = URLComponents(string: configuration.baseURLString + "/api/mobile/v1/report/bootstrap")
        let values: [(String, String?)] = [
            ("budgetId", filters.budgetId),
            ("accountId", filters.accountId),
            ("flag", filters.flag),
            ("datePreset", filters.datePreset),
            ("start", filters.start),
            ("end", filters.end),
        ]
        components?.queryItems = values.compactMap { key, value in
            guard let value, !value.isEmpty else { return nil }
            return URLQueryItem(name: key, value: value)
        }
        return try await request(path: components?.url?.absoluteString ?? "", token: token)
    }

    func generateAI(token: String, prompt: String) async throws -> String {
        guard let url = URL(string: configuration.baseURLString + "/api/ai/generate") else {
            throw APIClientError.invalidURL
        }
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.timeoutInterval = 35
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        request.httpBody = try JSONEncoder().encode(AIPromptRequest(prompt: prompt))

        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await session.data(for: request)
        } catch let error as URLError {
            if error.code == .cancelled { throw error }
            throw APIClientError.network(error.code == .timedOut ? "AI yanıtı zaman aşımına uğradı." : "AI servisine bağlanılamadı.")
        }
        guard let httpResponse = response as? HTTPURLResponse else { throw APIClientError.invalidResponse }
        guard (200..<300).contains(httpResponse.statusCode) else {
            let payload = try? JSONDecoder().decode(APIErrorPayload.self, from: data)
            throw APIClientError.http(status: httpResponse.statusCode, message: payload?.message ?? payload?.error?.detail ?? "AI yanıtı alınamadı.")
        }
        return try JSONDecoder().decode(AIResponse.self, from: data).text
    }

    private func request<T: Decodable>(path: String, token: String) async throws -> T {
        guard !configuration.baseURLString.isEmpty else { throw APIClientError.missingBaseURL }
        guard let baseURL = URL(string: configuration.baseURLString), let url = URL(string: path, relativeTo: baseURL) else {
            throw APIClientError.invalidURL
        }

        var request = URLRequest(url: url)
        request.httpMethod = "GET"
        request.timeoutInterval = 35
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")

        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await session.data(for: request)
        } catch let error as URLError {
            if error.code == .cancelled { throw error }
            if error.code == .timedOut {
                throw APIClientError.network("Sunucu yanıtı zaman aşımına uğradı. Yenilemek için tekrar deneyin.")
            }
            throw APIClientError.network("Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.")
        }
        guard let httpResponse = response as? HTTPURLResponse else { throw APIClientError.invalidResponse }
        guard (200..<300).contains(httpResponse.statusCode) else {
            let payload = try? JSONDecoder().decode(APIErrorPayload.self, from: data)
            let detail = payload?.message ?? payload?.error?.detail
            throw APIClientError.http(status: httpResponse.statusCode, message: detail ?? "İstek başarısız oldu (\(httpResponse.statusCode)).")
        }
        return try JSONDecoder().decode(T.self, from: data)
    }

    /// Set a transaction's payee (the "missing payee" fix). PUT /api/transactions/payee.
    func updatePayee(token: String, budgetId: String, transactionId: String, payeeName: String) async throws {
        guard let url = URL(string: configuration.baseURLString + "/api/transactions/payee") else {
            throw APIClientError.invalidURL
        }
        var request = URLRequest(url: url)
        request.httpMethod = "PUT"
        request.timeoutInterval = 30
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        request.httpBody = try JSONEncoder().encode(PayeeUpdateRequest(budgetId: budgetId, transactionId: transactionId, payeeName: payeeName))

        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await session.data(for: request)
        } catch let error as URLError {
            if error.code == .cancelled { throw error }
            throw APIClientError.network(error.code == .timedOut ? "İstek zaman aşımına uğradı." : "Sunucuya bağlanılamadı.")
        }
        guard let httpResponse = response as? HTTPURLResponse else { throw APIClientError.invalidResponse }
        guard (200..<300).contains(httpResponse.statusCode) else {
            let payload = try? JSONDecoder().decode(APIErrorPayload.self, from: data)
            throw APIClientError.http(status: httpResponse.statusCode, message: payload?.message ?? payload?.error?.detail ?? "Satıcı güncellenemedi.")
        }
    }
}

private struct AIPromptRequest: Encodable { let prompt: String }
private struct AIResponse: Decodable { let text: String }
private struct PayeeUpdateRequest: Encodable {
    let budgetId: String
    let transactionId: String
    let payeeName: String
}

private struct APIErrorPayload: Decodable {
    let message: String?
    let error: NestedAPIError?

    struct NestedAPIError: Decodable {
        let detail: String?
    }
}
