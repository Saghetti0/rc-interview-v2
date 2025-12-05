import { Notebook } from "./notebook";
import fs from "node:fs";
import * as ui from "./ui";

(async () => {
  console.log("Initializing notebook...");
  
  let notebook;
  
  if (fs.existsSync("notebook.json")) {
    notebook = Notebook.fromJson(fs.readFileSync("notebook.json", "utf-8"));
  } else {
    notebook = Notebook.new();
  }
  
  await ui.rootMenu(notebook);
  
  console.log("Saving changes...");
  fs.writeFileSync("notebook.json", notebook.toJson())
})();
