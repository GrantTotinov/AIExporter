AIExporter
Privacy Policy for AIExporter

Effective date: December 23, 2026

AIExporter (formerly AI Exporter / GPTChatDownloader) is a browser extension that allows users to export their conversations on ChatGPT, Claude, Gemini, DeepSeek, Grok, Perplexity, Microsoft Copilot, Mistral Le Chat, Meta AI, Kimi, Doubao, Qwen, Qianwen, Tencent Yuanbao, Z.ai, Google AI Mode and Gemini Enterprise as PDF, Word, HTML, an image (PNG), Markdown, plain text, JSON, CSV or Excel, copy conversations to the clipboard, open the data export that ChatGPT or Claude provides, gather chats from several AI sites into one file (a collection), optionally save exports directly to a GitHub repository, a Notion workspace or the user's own Google Drive, or upload them to the user's Drime Cloud account, and, when the user turns it on, back up new and changed conversations automatically into the Downloads folder, a private GitHub repository or the user's Google Drive.

This Privacy Policy explains what information AIExporter processes, how it is used, and where it is stored.

1. Information AIExporter Processes

AIExporter processes the following information when you use its features:
Conversation content from the supported AI chat sites

When you choose to export or copy a conversation, the extension accesses the conversation currently open on chatgpt.com, claude.ai, gemini.google.com, chat.deepseek.com, grok.com, perplexity.ai, copilot.microsoft.com, chat.mistral.ai, www.meta.ai, www.kimi.com, www.kimi.ai, www.doubao.com, chat.qwen.ai, www.qianwen.com, yuanbao.tencent.com or chat.z.ai, or the AI Mode thread or Gemini Enterprise chat open in the tab you opened AI Exporter on. When you use Save many chats, it also reads the list of your conversations on that site (their titles and dates) so that you can choose which ones to save, and then each conversation you choose.

AIExporter's content script runs on the pages of these fifteen sites, and on no other website, so that it is ready when you ask for an export. It reads a conversation only when you export, copy or save it, or press AIExporter's "Copy the open chat" keyboard shortcut.

This may include:

    User messages
    Assistant messages
    The reasoning ("thinking") a model showed before answering, and the web pages an answer cites, when the site provides them
    The date and time each message was sent, and the AI model that wrote an answer, when the site provides them
    Images attached to or generated in the conversation, when image bundling is enabled
    Files uploaded to the conversation, such as PDF, Word or text files, when image bundling is enabled (on ChatGPT and Claude)
    Conversation message identifiers
    Conversation structure and ordering information required to reconstruct the conversation

The web pages an answer cites are only written into the export as links; AIExporter does not visit them. The thinking is included in an export only when the "The AI's thinking" setting is on, the cited pages only while the "Sources and citations" setting is on, and the messages' dates and models only while the "Message dates and AI model" setting is on.

On chat.deepseek.com, DeepSeek's API needs the sign-in token that DeepSeek's website keeps in the page's storage. AIExporter reads it there and sends it only to DeepSeek's own API, as the website itself does; it does not store it.

Some of the other sites work the same way. On copilot.microsoft.com, www.kimi.com, www.kimi.ai and chat.z.ai, AIExporter reads the sign-in token the website keeps in the page's storage; on www.doubao.com and www.qianwen.com, it reads the device identifiers and the request-protection token the website keeps in the page's storage or cookies. Each of these is sent only to that same site's own API (for Qianwen, chat2-api.qianwen.com), as the website itself does, and is never stored by AIExporter.

On chat.mistral.ai and www.meta.ai, AIExporter does not call any API: it reads the conversation from the page that is open in your tab.

Google Search (www.google.com and Google's country domains, for AI Mode) and enterprise.gemini.google.com (Gemini Enterprise) are read the same way, from the open page, and only after you open AIExporter on that tab or press its copy shortcut there: the browser then lets AIExporter into that one tab ("activeTab"), and AIExporter puts its script into it ("scripting"). It has no access to your other Google searches or tabs, and none to these sites in the background.

ChatGPT or Claude data export

If you open the data export that ChatGPT or Claude sends you (a ZIP file or its conversations.json) on AIExporter's "Open a data export" page, the file is read entirely inside your browser, from your own disk. It is not uploaded anywhere, and nothing from it is kept after you close the page, except the files you choose to save.

AIExporter processes this information only to perform the export or copy operation requested by the user.

AIExporter does not operate its own server or backend for storing or processing conversation content. This applies equally to all export formats, including PDF: PDF files are generated entirely client-side, in the browser, using the conversation data already loaded in the page. No conversation content is uploaded anywhere to produce a PDF.
GitHub account information

If you choose to connect GitHub, AIExporter uses GitHub's OAuth Device Flow to authorize access to your GitHub account.

The extension may receive and process:

    A GitHub access token
    Your GitHub username
    Repository information needed to display repositories that you can push to

The GitHub access token is stored locally in the browser using Chrome's extension storage.

The extension does not receive or store your GitHub password.
Notion account information

If you choose to connect Notion, you paste the key of a Notion integration you created yourself. AIExporter uses it to read the name of your Notion workspace and the titles of the pages you shared with that integration, so that you can pick where to save.

The Notion integration key is stored locally in the browser using the extension's local storage. The extension does not receive or store your Notion password.
Drime Cloud account information

If you choose to connect Drime Cloud, you paste an access token you created in your Drime Cloud account. AIExporter uses it to check the token and read your account's email address (or, without one, its name), which the Settings page shows, and to upload your exports.

The Drime Cloud access token is stored locally in the browser using the extension's local storage. The extension does not receive or store your Drime Cloud password.
Google Drive account information

If you choose to connect Google Drive, you sign in to your Google account in a Google sign-in window that the browser opens (through its identity API). AIExporter asks Google only for the "drive.file" permission, which lets it see and change only the files and folders that AIExporter itself made in your Drive, and nothing else in it. Google gives AIExporter an access token, valid for about an hour, which it uses to read your Google account's email address (or, without one, its name), which the Settings page shows, and to save files into your Drive.

The Google access token, the time it runs out and your account's email address are stored locally in the browser using the extension's local storage. The extension does not receive or store your Google password.

2. How Information Is Used

Information is used only to provide the functionality requested by the user.
Local export

When you choose to export a conversation as .pdf, .docx, .html, .png, .md, .txt, .json, .csv or .xlsx, the conversation content is processed locally by the extension and provided to Chrome's download functionality. PDF generation happens entirely within the browser; no conversation data leaves your device as part of this process.
Clipboard

When you choose Copy Conversation, or press its keyboard shortcut, the exported conversation is written to the clipboard - as Markdown text and as formatted text - so that you can paste it elsewhere.

Google Docs, Continue in another AI and Cite work through the clipboard too. Google Docs copies the conversation and opens a new, empty Google Doc (docs.new) in a new tab; Continue in another AI copies it with a short instruction and opens the AI chat site you pick in a new tab. AIExporter does not type, paste or send anything into those tabs: the conversation reaches Google or the other AI service only if you paste it there yourself. Cite only copies a reference (the title, site, date and link) to the clipboard.
GitHub export

When you explicitly choose Save to GitHub, the selected conversation export is sent directly to GitHub's API and saved in the GitHub repository selected by you, under the exports/ directory.

AIExporter does not send GitHub exports to a server operated by the developer.
Automatic backup

When you turn on Automatic backup in the settings, AIExporter regularly (every hour, day or week, as you choose) asks the supported chat sites that are open in your browser's tabs for the list of your conversations, using your existing session on each site, and loads the conversations that are new or have changed since the last backup - the same way Save many chats does. It saves them as files either to your Downloads folder, through the browser's download functionality, or to the private GitHub repository you selected, through GitHub's API. AIExporter never opens a chat site for a backup, leaves tabs in private (incognito) windows alone, and does not send backups to a server operated by the developer. Turning Automatic backup off stops it.

When Google Drive is the place chosen for the backup, each conversation is sent directly to Google Drive's API (www.googleapis.com) as a web page (HTML), which Google turns into a Google Doc in the "AI Exporter backup" folder of your Drive. When the conversation changes, the same Google Doc is updated instead of a new one being made.
Notion export

When you explicitly choose Save to Notion, the selected messages are sent directly to Notion's API (api.notion.com) and saved as a new page inside the Notion page you selected. Images from the conversation are not sent to Notion.

AIExporter does not send Notion exports to a server operated by the developer.
Drime Cloud upload

While Drime Cloud is connected, each file you save from the popup, from Save many chats or from the data export page is also uploaded to your Drime Cloud account: AIExporter asks Drime Cloud's API (app.drime.cloud) for an upload address, sends the file to Drime Cloud's storage (Cloudflare R2, *.r2.cloudflarestorage.com) and registers it in your account. Automatic backups are not uploaded.

AIExporter does not send Drime Cloud uploads to a server operated by the developer.
Google Drive

When you explicitly choose Save to Google Drive in the popup, the selected messages are sent directly from your browser to Google Drive's API (www.googleapis.com) and saved in the "AI Exporter" folder of your Drive, either as a Google Doc (Google turns the Word export into one) or as a file of the type you picked. Saving the same chat as a Google Doc again updates that Google Doc. The folder may be moved anywhere in your Drive, including a shared drive. The files uploaded to the conversation are saved in a folder next to the Google Doc. If you turn on "Upload every file I save too" under Google Drive in the settings, each file you save from the popup, from Save many chats, from the collection or from the data export page is also uploaded, as it is, to the same folder.

AIExporter does not send Google Drive files to a server operated by the developer.

AIExporter's use and transfer to any other app of information received from Google APIs will adhere to the Google API Services User Data Policy, including the Limited Use requirements. AIExporter uses the Google Drive access only to save the files you ask it to save into your own Drive, does not read your other Drive files, does not use the information for advertising, and does not transfer it to anyone.
Collection

When you choose Add to collection, the chat (or the messages you picked from it), with its pictures and uploaded files, is kept in the browser's own storage (IndexedDB) on your device, so that you can later save several chats as one file. It is never uploaded by the collection itself, and it stays there until you remove it, clear the collection or remove the extension.

3. GitHub Authorization

GitHub integration is optional. AIExporter asks the browser for permission to reach github.com and api.github.com only when you connect GitHub.

If you choose to connect GitHub, AIExporter uses GitHub's OAuth Device Flow. Authorization takes place through GitHub's website.

AIExporter does not ask for or store your GitHub password.

The GitHub access token is stored locally using Chrome's local extension storage and is used only to make the GitHub API requests required by the extension.

The token is not stored using Chrome's synchronized storage.

You can disconnect GitHub at any time from the extension's Settings page. Disconnecting removes the stored GitHub access token from the extension's local storage.

If GitHub reports that the stored token is invalid or revoked, AIExporter automatically removes the stored token and treats the GitHub connection as disconnected.
Notion Authorization

Notion integration is optional. AIExporter asks the browser for permission to reach api.notion.com only when you connect Notion.

You connect Notion with an integration key: you create your own Notion integration, paste its key into the extension's Settings page, and choose in Notion which pages the integration may use. No developer-operated service is involved.

You can disconnect Notion at any time from the extension's Settings page, which removes the stored Notion integration key. You can also remove AIExporter's access from Notion's own Settings, under Connections.
Drime Cloud Authorization

Drime Cloud integration is optional. AIExporter asks the browser for permission to reach app.drime.cloud and Drime Cloud's storage (*.r2.cloudflarestorage.com) only when you connect Drime Cloud.

You connect Drime Cloud with an access token you create in your Drime Cloud account. You can disconnect Drime Cloud at any time from the extension's Settings page, which removes the stored token. You can also delete the token in your Drime Cloud account.
Google Drive Authorization

Google Drive integration is optional. AIExporter asks the browser for permission to reach Google Drive's API (www.googleapis.com), and in Chrome and Edge for the browser's sign-in API ("identity"), only when you connect Google Drive.

You connect Google Drive by signing in to Google in a window that Google itself shows; AIExporter never sees your password. When the hour-long access runs out, AIExporter asks Google for a new one without showing anything; if Google needs you to sign in again, the popup or the automatic backup says so and you sign in again from there or from the Settings page.

You can disconnect Google Drive at any time from the extension's Settings page, which removes the stored token and asks Google to revoke it. You can also remove AIExporter's access in your Google Account, under Security, Third-party apps & services. The files already saved stay in your Drive.

4. Data Storage

AIExporter does not maintain a remote database or server for user data.
Conversation content

Conversation content is not persistently stored by AIExporter, except the chats you add to the collection, which are kept in the browser's IndexedDB storage on your device until you remove them, clear the collection or remove the extension.

During an export, conversation data exists temporarily in the extension's runtime memory while the export (Markdown, plain text, or PDF) is being generated.

If you choose to save an export to GitHub, the resulting file is stored in the GitHub repository selected by you. If you choose to save an export to Notion, the resulting page is stored in your Notion workspace.
GitHub and Notion access tokens

The GitHub access token is stored locally in Chrome extension storage on the user's device.

It is removed when the user disconnects GitHub through the extension or when the token is detected to be invalid or revoked. The Notion integration key is stored and removed the same way, and so is the Drime Cloud access token, with the email address or name of the Drime Cloud account it belongs to, and the Google Drive access token, with the time it runs out and the email address or name of the Google account it belongs to.
Google Drive folders and backups

While Google Drive is connected, the identifiers of the folders AIExporter made in your Drive, and the identifier of each conversation (for the automatic backup) or its address (for the popup) with the identifier of the Google Doc or file it was saved to, are kept in the extension's local storage, so that the same folder and the same Google Doc are used again rather than new ones being made. The folders and Google Docs also carry a small private mark (a Drive "app property") with the same names and identifiers, which only AIExporter can see, so that they are found again after the extension is reinstalled. No conversation titles or content are kept by AIExporter.
Extension settings

Export preferences, such as heading style, timestamp preference, message spacing, the file name pattern, whether sources and the AI's thinking are included, and export format, are stored using Chrome's extension storage so that the selected preferences can be used across browser sessions. The name of the GitHub repository and the ID of the Notion page an export was last saved to are kept in the extension's local storage, so that the popup can suggest them again.
Chats saved with Save many chats

Once a ZIP file made by Save many chats has been saved to your computer, the identifiers of the conversations it holds, and the time each one was last used, are kept in the extension's local storage, so that Save many chats can show which conversations are saved already and offer just the ones not saved yet or changed since. No conversation titles or content are kept. Removing the extension removes this list.
Automatic backup

The automatic backup's settings (whether it is on, how often it runs, where it saves, the file type and the name of the GitHub repository), the identifiers of the conversations it has saved with the time each one was last used, and the outcome of the last backup (when it ran, how many conversations it saved, and any error message) are kept in the extension's local storage. When the backup is set to only the chats you choose, the address and title of each chat you chose are kept there too. No other conversation titles, and no conversation content, are kept. Removing the extension removes this information.
Update status

The version number of the newest AIExporter release and the time of the last update check are stored in the extension's local storage, so that the popup can show whether the installed version is up to date.

5. Data Sharing

AIExporter does not sell, rent, or share user data with advertisers, analytics providers, data brokers, or other third parties.

The extension communicates with the following external services when their functionality is used:

    ChatGPT (chatgpt.com) — to access the currently open conversation using the user's existing authenticated ChatGPT session, and, when image bundling is enabled, ChatGPT's file servers to download the pictures and files uploaded to the conversation.
    Claude (claude.ai) — to access the currently open conversation using the user's existing authenticated Claude session, and, when image bundling is enabled, to download the pictures and PDF files uploaded to the conversation.
    Gemini (gemini.google.com) — to access the currently open conversation using the user's existing authenticated Google session, and, when image bundling is enabled, Google's image servers (such as lh3.googleusercontent.com) to download the conversation's images.
    DeepSeek (chat.deepseek.com) — to access the currently open conversation using the user's existing DeepSeek session, and, when image bundling is enabled, DeepSeek's file service (files.deepseeksvc.com) to download the images uploaded to the conversation.
    Grok (grok.com) — to access the currently open conversation using the user's existing authenticated Grok session, and, when image bundling is enabled, Grok's asset server (assets.grok.com) to download the conversation's images.
    Perplexity (perplexity.ai) — to access the currently open conversation using the user's existing authenticated Perplexity session, and, when image bundling is enabled, the servers that host the images attached to the conversation.
    GitHub (github.com and api.github.com) — when the user connects GitHub, explicitly saves an export to GitHub, or turns on automatic backup into a GitHub repository.
    Notion (api.notion.com) — when the user connects Notion, picks a page, or explicitly saves an export to Notion.
    Drime Cloud (app.drime.cloud, and its storage on *.r2.cloudflarestorage.com) — when the user connects Drime Cloud, and, while it is connected, to upload each file the user saves (see Drime Cloud upload).
    Google (accounts.google.com, www.googleapis.com and oauth2.googleapis.com) — when the user connects Google Drive (to sign in), saves an export to Google Drive, turns on automatic backup into Google Drive or turns on the copy of every download (to save the files), and disconnects Google Drive (to revoke the access token).
    Microsoft Copilot (copilot.microsoft.com), Kimi (www.kimi.com and www.kimi.ai), Doubao (www.doubao.com), Qwen (chat.qwen.ai), Qianwen (www.qianwen.com and chat2-api.qianwen.com), Tencent Yuanbao (yuanbao.tencent.com) and Z.ai (chat.z.ai) — to access the currently open conversation, or the list of your conversations for Save many chats, using the user's existing session on that site.
    Mistral Le Chat (chat.mistral.ai), Meta AI (www.meta.ai), Google AI Mode (www.google.com) and Gemini Enterprise (enterprise.gemini.google.com) — no requests are made; the conversation is read from the open page.
    Chrome Web Store or Firefox Add-ons (addons.mozilla.org) — to check whether a newer version of AIExporter is available. In Chrome, this check goes through the browser's own extension update service. In Firefox, the extension asks the public addons.mozilla.org API for AIExporter's current version, sending only AIExporter's public add-on ID and no cookies. No conversation content or personal data is included in either check.

GitHub, Notion, Google and Drime Cloud receive information according to the functionality and permissions authorized by the user.

No conversation content is sent to the developer's own servers, regardless of export format.

6. User Control

You control when AIExporter processes a conversation.

You can:

    Export a conversation locally as PDF, Word, HTML, an image, Markdown, plain text, JSON, CSV or Excel.
    Copy a conversation to the clipboard.
    Choose whether to save an export to GitHub.
    Choose which GitHub repository receives an export.
    Disconnect GitHub from the extension's Settings page.
    Turn automatic backup on or off, and choose how often it runs, where it saves and which private GitHub repository receives it.
    Choose whether to save an export to Notion, and which Notion page receives it.
    Disconnect Notion from the extension's Settings page.
    Connect or disconnect Drime Cloud from the extension's Settings page.
    Choose whether to save an export to Google Drive, turn on or off the copy of every download to Google Drive, and connect or disconnect Google Drive from the extension's Settings page.
    Remove chats from the collection, or clear it.
    Remove the extension from Chrome.

Removing the extension also removes its locally stored extension data managed by Chrome.

Files previously exported to your computer or saved to GitHub are not automatically deleted by uninstalling the extension. Those files remain under your control and can be deleted separately.

7. Data Security

AIExporter is designed to minimize data handling.

The extension:

    Does not operate a server for user conversation data, for any export format.
    Stores the GitHub access token locally rather than in synchronized Chrome storage.
    Does not store GitHub passwords.
    Stores the Notion integration key, the Drime Cloud access token and the Google Drive access token locally rather than in synchronized Chrome storage.
    Asks Google only for access to the files AIExporter itself makes in your Drive ("drive.file").
    Sends conversation content to GitHub, Notion, Google Drive or Drime Cloud only when the user explicitly chooses a GitHub, Notion or Google Drive export, turns on automatic backup into a GitHub repository or Google Drive, turns on the copy of every download to Google Drive, or connects Drime Cloud.
    Uses HTTPS when communicating with the supported AI chat sites, GitHub, Notion, Google, Drime Cloud and add-on store endpoints.

No method of electronic storage or transmission can guarantee absolute security. Users should take appropriate care when exporting sensitive conversations to external destinations such as GitHub, Notion, Google Drive or Drime Cloud.

8. Third-Party Services

AIExporter relies on third-party services for functionality:
ChatGPT

AIExporter operates on chatgpt.com and uses the authenticated session already established by the user in the ChatGPT website.

AIExporter does not collect or store the user's ChatGPT password.
Claude

AIExporter operates on claude.ai and uses the authenticated session already established by the user in the Claude website.

AIExporter does not collect or store the user's Claude login credentials.
Gemini

AIExporter operates on gemini.google.com and uses the authenticated session already established by the user in the Gemini website.

AIExporter does not collect or store the user's Google login credentials.
DeepSeek

AIExporter operates on chat.deepseek.com and uses the authenticated session already established by the user in the DeepSeek website.

AIExporter does not collect or store the user's DeepSeek login credentials.
Grok

AIExporter operates on grok.com and uses the authenticated session already established by the user in the Grok website.

AIExporter does not collect or store the user's Grok or X login credentials.
Perplexity

AIExporter operates on perplexity.ai and uses the authenticated session already established by the user in the Perplexity website.

AIExporter does not collect or store the user's Perplexity login credentials.
Other AI chat sites

AIExporter operates on copilot.microsoft.com, chat.mistral.ai, www.meta.ai, www.kimi.com, www.kimi.ai, www.doubao.com, chat.qwen.ai, www.qianwen.com, yuanbao.tencent.com and chat.z.ai and uses the session already established by the user on each website.

AIExporter does not collect or store the user's login credentials for any of these sites.
GitHub

GitHub integration uses GitHub's OAuth Device Flow and GitHub REST API.

When a user chooses to use GitHub integration, GitHub processes the information according to its own terms and privacy practices.
Notion

Notion integration uses an integration key created by the user, and the Notion REST API.

When a user chooses to use Notion integration, Notion processes the information according to its own terms and privacy practices.
Drime Cloud

Drime Cloud integration uses an access token created by the user, and Drime Cloud's API.

When a user chooses to use Drime Cloud integration, Drime Cloud processes the information according to its own terms and privacy practices.
Google Drive

Google Drive integration uses Google's OAuth 2.0 sign-in, through the browser's identity API, and the Google Drive API.

When a user chooses to use Google Drive integration, Google processes the information according to its own terms and privacy practices.

9. Children's Privacy

AIExporter is not specifically directed at children and does not knowingly collect personal information from children.

10. Changes to This Privacy Policy

This Privacy Policy may be updated when AIExporter's functionality or data practices change.

The updated version will be published at the same Privacy Policy URL. The effective date at the top of this document will be updated when material changes are made.

11. Contact

For privacy questions, concerns, or requests regarding AIExporter, contact:

Grant Totinov Email: granttotinov604@gmail.com 12. License

AIExporter is source-available software. The source code is publicly available in the project's GitHub repository at github.com/GrantTotinov/AIExporter.

The project is licensed under the PolyForm Noncommercial License 1.0.0. Use, modification, and redistribution of AIExporter are permitted only for noncommercial purposes under that license, unless you have separate written permission from the Project Owner.

This Privacy Policy describes the data practices of the AIExporter extension and does not modify the terms of the project's LICENSE, CLA, or NOTICE.
This site is open source. Improve this page.
