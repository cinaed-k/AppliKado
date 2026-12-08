// This distribution already includes the online edition. Verify without overwriting local files.
import {access,readFile} from "node:fs/promises";
const root=new URL("./",import.meta.url);
const required=["online/client.mjs","online/backend.mjs","online/build.mjs","supabase/migrations/202612030001_applikado.sql","supabase/seed.sql",".env.example","netlify.toml"];
for(const name of required)await access(new URL(name,root));
const pkg=JSON.parse(await readFile(new URL("package.json",root),"utf8"));
if(!pkg.scripts?.["build:online"])throw Error("The online build command is missing.");
console.log("AppliKado online edition is ready. Existing files and credentials were not changed.");
console.log("Copy your existing .env into this folder if needed, run npm ci, npm run build:online, then npm start. See docs/DEPLOYMENT.md for current guidance.");
