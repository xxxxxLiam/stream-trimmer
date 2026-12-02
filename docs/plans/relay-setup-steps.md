# Setting up the crash-report relay (for Liam, about 10 minutes)
`relay/dist/worker.js` is ready (stream-trimmer repo, folder `relay/dist/`; it is one file, about 12 KB). Everything is in a web browser; nothing is installed.

1. **Make a GitHub token.** On GitHub: Settings, then Developer settings, then Personal access tokens, then Fine-grained tokens, then Generate new token. Name it "Clipr relay". Under Repository access, choose Only select repositories and pick **stream-trimmer**. Under Permissions, set **Issues** to Read and write, and leave everything else at No access. Generate the token and copy it (it's shown once).
2. **Make a Cloudflare account** at dash.cloudflare.com (the free plan is enough).
3. **Create the Worker.** In Cloudflare: Workers and Pages, then Create, then Create Worker. Name it `clipr-relay`, then Deploy.
4. **Paste the code.** Choose Edit code, delete what's there, paste the whole contents of `relay/dist/worker.js` (open it on GitHub in the stream-trimmer repo, choose Raw, select all, copy), and choose Deploy.
5. **Add the token as a secret.** Go to the Worker's Settings, then Variables and Secrets, then Add. Type: Secret. Name: `GITHUB_TOKEN`. Value: the token from step 1. Save.
6. **Send the address.** Copy the Worker's address (it looks like `https://clipr-relay.<your-name>.workers.dev`) and paste it in the Planning or Engine thread. Engine then puts it in `RELAY_URL` (`src/main/features/reports/services/relayConfig.ts`) and sends one test report. Reports people pressed Send on before then are kept on their computers and sent on a later launch.

Optional: in Cloudflare, Security, then WAF, then Rate limiting rules, add one rule that limits `/report` to 10 requests a minute per IP.
