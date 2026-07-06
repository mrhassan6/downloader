import { google } from 'googleapis';
import { Readable } from 'stream';

const TARGET_URL = process.env.TARGET_URL;
const CLIENT_ID = process.env.GD_CLIENT_ID;
const CLIENT_SECRET = process.env.GD_CLIENT_SECRET;
const REFRESH_TOKEN = process.env.GD_REFRESH_TOKEN;
const FOLDER_ID = process.env.GD_FOLDER_ID;

if (!TARGET_URL || !CLIENT_ID || !CLIENT_SECRET || !REFRESH_TOKEN) {
    console.error("[CRITICAL] Missing required configuration keys!");
    process.exit(1);
}

const oauth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, 'https://developers.google.com/oauthplayground');
oauth2Client.setCredentials({ refresh_token: REFRESH_TOKEN });
const drive = google.drive({ version: 'v3', auth: oauth2Client });

async function downloadAndUpload() {
    try {
        console.log("Fetching target data...");
        const response = await fetch(TARGET_URL, { signal: AbortSignal.timeout(15000) });
        if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
        const data = await response.json();

        const dateStr = new Date().toISOString().split('T')[0];
        const filename = `data-${dateStr}.json`;

        const jsonString = JSON.stringify(data, null, 2);
        const bufferStream = new Readable();
        bufferStream.push(jsonString);
        bufferStream.push(null);

        const fileMetadata = { name: filename, mimeType: 'application/json' };
        if (FOLDER_ID) fileMetadata.parents = [FOLDER_ID];

        console.log(`Uploading ${filename} to Google Drive...`);
        const driveResponse = await drive.files.create({
            requestBody: fileMetadata,
            media: { mimeType: 'application/json', body: bufferStream },
            fields: 'id'
        });
        
        console.log(`[SUCCESS] File uploaded perfectly! ID: ${driveResponse.data.id}`);
        process.exit(0);
    } catch (error) {
        console.error("[CRITICAL FAILURE]:", error.message);
        process.exit(1);
    }
}

downloadAndUpload();