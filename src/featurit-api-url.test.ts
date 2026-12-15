import { Featurit, FeaturitSetup } from "./featurit";
import { DefaultFeaturitUserContext } from "./default-featurit-user-context";
import fetchMock from "jest-fetch-mock";
import * as mockResponseWithoutContext from "../test/mockApiResponseWithoutContext.json";

const API_KEY = "browser-key";
const FEATURIT_URL = `https://test.featurit.com/api/v1/${API_KEY}`;
const RELAY_URL = `http://localhost:8000/api/v1/${API_KEY}`;

describe("Featurit apiUrl", () => {
  jest.useFakeTimers();

  beforeEach(() => {
    fetchMock.mockResponse(JSON.stringify(mockResponseWithoutContext));
  });

  afterEach(() => {
    fetchMock.resetMocks();
    localStorage.clear();
    jest.clearAllTimers();
  });

  function createFeaturit(
    apiUrl?: string,
    options: Partial<FeaturitSetup> = {},
  ): Featurit {
    return new Featurit({
      tenantIdentifier: "test",
      frontendApiKey: API_KEY,
      apiUrl,
      apiClient: fetchMock,
      ...options,
    });
  }

  function requestedUrl(callIndex: number = 0): string {
    return String(fetchMock.mock.calls[callIndex][0]);
  }

  test("Without apiUrl the flags are requested from the FeaturIT tenant.", async () => {
    await createFeaturit().init();

    expect(requestedUrl()).toBe(`${FEATURIT_URL}/feature-flags/segmented?`);
  });

  test.each([[""], ["   "], ["/"]])(
    "An empty apiUrl (%j) is ignored.",
    async (apiUrl: string) => {
      await createFeaturit(apiUrl).init();

      expect(requestedUrl()).toBe(`${FEATURIT_URL}/feature-flags/segmented?`);
    },
  );

  test("apiUrl replaces the FeaturIT URL.", async () => {
    await createFeaturit("https://relay.example.com/api/v1").init();

    expect(requestedUrl()).toBe(
      `https://relay.example.com/api/v1/${API_KEY}/feature-flags/segmented?`,
    );
  });

  test("apiUrl keeps the http scheme and the port.", async () => {
    await createFeaturit("http://localhost:8000/api/v1").init();

    expect(requestedUrl()).toBe(`${RELAY_URL}/feature-flags/segmented?`);
  });

  test("Spaces and trailing slashes of apiUrl are removed.", async () => {
    await createFeaturit("  http://localhost:8000/api/v1//  ").init();

    expect(requestedUrl()).toBe(`${RELAY_URL}/feature-flags/segmented?`);
  });

  test("Tracking events and people are sent to apiUrl.", async () => {
    const featurit = createFeaturit("http://localhost:8000/api/v1", {
      enableTracking: true,
      featuritUserContext: new DefaultFeaturitUserContext(
        "1111",
        "2222",
        "192.168.1.10",
      ),
    });

    featurit.trackPerson();
    featurit.track("CHECKOUT");
    await featurit.flush();

    const urls = fetchMock.mock.calls.map((call) => String(call[0]));
    expect(urls).toContain(`${RELAY_URL}/track`);
    expect(urls).toContain(`${RELAY_URL}/people`);
  });

  test("Tracking events and people sent with sendBeacon go to apiUrl.", async () => {
    const sendBeacon = jest.fn(() => true);
    window.navigator.sendBeacon = sendBeacon;

    const featurit = createFeaturit("http://localhost:8000/api/v1", {
      enableTracking: true,
      featuritUserContext: new DefaultFeaturitUserContext(
        "1111",
        "2222",
        "192.168.1.10",
      ),
    });
    featurit.trackPerson();
    featurit.track("TEST_EVENT");

    window.dispatchEvent(
      new PageTransitionEvent("pagehide", { persisted: true }),
    );
    await jest.advanceTimersByTimeAsync(0);

    expect(sendBeacon).toHaveBeenCalledWith(
      `${RELAY_URL}/track`,
      expect.any(String),
    );
    expect(sendBeacon).toHaveBeenCalledWith(
      `${RELAY_URL}/people`,
      expect.any(String),
    );
  });

  test("Analytics are sent to apiUrl.", async () => {
    const featurit = createFeaturit("http://localhost:8000/api/v1", {
      enableAnalytics: true,
      sendAnalyticsIntervalMinutes: 1,
    });

    await featurit.init();
    featurit.isActive("TEST_A");
    await jest.advanceTimersByTimeAsync(60 * 1000);

    const urls = fetchMock.mock.calls.map((call) => String(call[0]));
    expect(urls).toContain(`${RELAY_URL}/analytics`);
  });

  test.each([
    ["no scheme", "relay.example.com/api/v1"],
    ["protocol-relative", "//relay.example.com/api/v1"],
    ["unsupported scheme", "ftp://relay.example.com/api/v1"],
    ["not a URL", "not a url"],
  ])("An invalid apiUrl (%s) throws an error.", (_: string, apiUrl: string) => {
    expect(() => createFeaturit(apiUrl)).toThrow(
      "The API URL must be an absolute http or https URL",
    );
  });

  test("apiUrl that already ends with the API key logs a warning.", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});

    createFeaturit(`http://localhost:8000/api/v1/${API_KEY}`);

    expect(warn).toHaveBeenCalledWith(
      "The API URL should not include the frontend API key: the SDK appends it.",
    );
    warn.mockRestore();
  });

  test("A valid apiUrl does not log a warning.", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});

    createFeaturit("http://localhost:8000/api/v1");

    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
