const { app } = require("@azure/functions");
const { TableClient, AzureNamedKeyCredential } = require("@azure/data-tables");
const { nanoid } = require("nanoid");

const accountName = process.env.STORAGE_ACCOUNT_NAME;
const accountKey = process.env.AZURE_STORAGE_ACCOUNT_ACCESS_KEY;
const tableName = "UrlMappings";

const credential = new AzureNamedKeyCredential(accountName, accountKey);
const tableClient = new TableClient(
  `https://${accountName}.table.core.windows.net`,
  tableName,
  credential
);

app.http("CreateShortUrl", {
  methods: ["POST"],
  authLevel: "anonymous",
  handler: async (request, context) => {
    try {
      const { longUrl } = request.body;
      if (!longUrl) {
        return {
          status: 400,
          body: "Please provide a 'url' in the request body.",
        };
      }

      const shortId = nanoid(8);
      const urlMapping = {
        partitionKey: "url-shortener",
        rowKey: shortId,
        longUrl: longUrl,
      };

      await tableClient.createEntity(urlMapping);

      const shortUrl = `${request.url.split("/api/")[0]}/${shortId}`;
      return {
        status: 200,
        body: JSON.stringify({ shortUrl: shortUrl }),
        headers: {
          "Content-Type": "application/json",
        },
      };
    } catch (error) {
      context.log(`Error: ${error.message}`);
      return {
        status: 500,
        body: "An error occurred while creating the short URL.",
      };
    }
  },
});
