const mockGetParameter = jest.fn();

jest.mock("aws-sdk", () => ({
  SSM: jest.fn(() => ({ getParameter: mockGetParameter }))
}));

const { getSecret } = require("./secrets");

const ssmResolves = (Value) => ({
  promise: () => Promise.resolve({ Parameter: { Value } })
});
const ssmRejects = (error) => ({ promise: () => Promise.reject(error) });

describe("getSecret", () => {
  beforeEach(() => mockGetParameter.mockReset());

  afterEach(() => {
    delete process.env.PLAIN_SECRET;
    delete process.env.CACHED_SECRET_PARAM;
    delete process.env.RETRY_SECRET_PARAM;
  });

  it("should return the environment variable when no parameter name is configured", async () => {
    process.env.PLAIN_SECRET = "plain-value";
    await expect(getSecret("PLAIN_SECRET")).resolves.toBe("plain-value");
    expect(mockGetParameter).not.toHaveBeenCalled();
  });

  it("should read the parameter from SSM once and reuse it", async () => {
    process.env.CACHED_SECRET_PARAM = "/opencerts/test/cached-secret";
    mockGetParameter.mockReturnValue(ssmResolves("ssm-value"));
    await expect(getSecret("CACHED_SECRET")).resolves.toBe("ssm-value");
    await expect(getSecret("CACHED_SECRET")).resolves.toBe("ssm-value");
    expect(mockGetParameter).toHaveBeenCalledTimes(1);
    expect(mockGetParameter).toHaveBeenCalledWith({
      Name: "/opencerts/test/cached-secret",
      WithDecryption: true
    });
  });

  it("should try SSM again after a failed lookup", async () => {
    process.env.RETRY_SECRET_PARAM = "/opencerts/test/retry-secret";
    mockGetParameter
      .mockReturnValueOnce(ssmRejects(new Error("Rate exceeded")))
      .mockReturnValueOnce(ssmResolves("ssm-value"));
    await expect(getSecret("RETRY_SECRET")).rejects.toThrow("Rate exceeded");
    await expect(getSecret("RETRY_SECRET")).resolves.toBe("ssm-value");
    expect(mockGetParameter).toHaveBeenCalledTimes(2);
  });
});
