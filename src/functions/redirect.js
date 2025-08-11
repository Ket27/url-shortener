const { app } = require("@azure/functions");
const { TableClient, AzureNamedKeyCredential } = require("@azure/data-tables");

const accountName = process.env.STORAGE_ACCOUNT_NAME;
const accountKey = process.env.AZURE_STORAGE_ACCOUNT_ACCESS_KEY;
const tableName = "UrlMappings";

const credential = new AzureNamedKeyCredential(accountName, accountKey);
const tableClient = new TableClient(
  `https://${accountName}.table.core.windows.net`,
  tableName,
  credential
);

app.http("RedirectUrl", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "{shortId}",
  handler: async (request, context) => {
    try {
      const { shortId } = request.params;
      if (!shortId) {
        return {
          status: 400,
          body: "Please provide a short ID in the URL.",
        };
      }

      const entity = await tableClient.getEntity("url-shortener", shortId);

      if (entity && entity.longUrl) {
        return {
          status: 302,
          headers: {
            Location: entity.longUrl,
          },
        };
      } else {
        return {
          status: 404,
          body: "URL not found.",
        };
      }
    } catch (error) {
      if (error.statusCode === 404) {
        return {
          status: 404,
          body: "URL not found.",
        };
      }
      context.log(`Error: ${error.message}`);
      return {
        status: 500,
        body: "An error occurred while retrieving the URL.",
      };
    }
  },
});
