const aws = require("aws-sdk");

const cache = {};

/**
 * Returns the secret NAME. When NAME_PARAM is set (the prod and dev stages), it names an SSM
 * SecureString parameter that is read once per container with the function's IAM role, so the
 * secret never appears in the function configuration. Otherwise (local development, tests) the
 * plain NAME environment variable is used.
 */
const getSecret = async (name) => {
  const parameterName = process.env[`${name}_PARAM`];
  if (!parameterName) return process.env[name];
  if (!cache[name]) {
    cache[name] = new aws.SSM()
      .getParameter({ Name: parameterName, WithDecryption: true })
      .promise()
      .then(({ Parameter }) => Parameter.Value)
      .catch((e) => {
        // don't keep a failed lookup, the next request tries again
        delete cache[name];
        throw e;
      });
  }
  return cache[name];
};

module.exports = { getSecret };
