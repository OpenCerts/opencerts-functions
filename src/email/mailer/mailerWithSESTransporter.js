const aws = require("aws-sdk");
const nodemailer = require("nodemailer");
const mailer = require("./mailer");
const config = require("../config");

// sends with the function's IAM role; a stored key pair is only used when one is configured
// (local development), the dev and prod deploys no longer provide one
const sesOptions = { apiVersion: "2010-12-01", region: config.ses.region };
if (config.ses.accessKeyId && config.ses.secretAccessKey) {
  sesOptions.accessKeyId = config.ses.accessKeyId;
  sesOptions.secretAccessKey = config.ses.secretAccessKey;
}
const SES = new aws.SES(sesOptions);

const sesTransporter = nodemailer.createTransport({ SES });

module.exports = mailer(sesTransporter);
