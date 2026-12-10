
export default {
  async open(root, os, arg) {
    let owner = "olivergptreal";
    let repo = "PAS-OS";

    root.innerHTML = `
      <div style="padding:15px;height:100%;overflow:auto;color:var(--fg);background:var(--el)">
        <h2>🐙 GitHub</h2>
        <p>Browse GitHub repositories inside OUS-OS.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <input id="gh-owner" value="olivergptreal" placeholder="Owner">
          <input id="gh-repo" value="PAS-OS" placeholder="Repository">
          <button id="gh-open">Open Repository</button>
          <button id="gh-commits">Recent Commits</button>
        </div>
        <p id="gh-status">Ready</p>
        <div id="gh-files"></div>
        <pre id="gh-content" style="white-space:pre-wrap;overflow:auto;background:var(--card);padding:12px;border-radius:8px"></pre>
      </div>
    `;

    const $ = id => root.querySelector("#" + id);
    const status = text => $("gh-status").textContent = text;

    function api(path) {
      return fetch(
        `https://api.github.com/repos/${owner}/${repo}/${path}`,
        { headers: { Accept: "application/vnd.github+json" } }
      ).then(async response => {
        if (!response.ok) throw new Error("GitHub error: " + response.status);
        return response.json();
      });
    }

    async function openFolder(path = "") {
      try {
        $("gh-content").textContent = "";
        status("Loading files...");
        const files = await api("contents/" + path);
        $("gh-files").replaceChildren();

        if (path) {
          const back = document.createElement("button");
          back.textContent = "⬅ Back";
          back.onclick = () => openFolder(path.split("/").slice(0,-1).join("/"));
          $("gh-files").append(back);
        }

        for (const file of files) {
          const button = document.createElement("button");
          button.textContent = (file.type === "dir" ? "📁 " : "📄 ") + file.name;
          button.style.cssText = "display:block;width:100%;text-align:left;padding:9px;margin:4px 0";
          button.onclick = () => file.type === "dir"
            ? openFolder(file.path)
            : openFile(file);
          $("gh-files").append(button);
        }
        status("Showing " + owner + "/" + repo + "/" + path);
      } catch (error) {
        status(error.message);
      }
    }

    async function openFile(file) {
      try {
        status("Opening " + file.name);
        const data = await api("contents/" + file.path);
        const decoded = decodeURIComponent(escape(atob(data.content.replace(/\s/g, ""))));
        $("gh-content").textContent = decoded;
        status("Viewing " + file.path + " (read-only)");
      } catch (error) {
        status(error.message);
      }
    }

    async function commits() {
      try {
        status("Loading commits...");
        const data = await api("commits?per_page=15");
        $("gh-files").replaceChildren();
        $("gh-content").textContent = data.map(commit =>
          commit.commit.message.split("\n")[0] +
          "\n" + commit.commit.author.name +
          "\n" + commit.sha.slice(0, 7) + "\n"
        ).join("\n--------------------\n");
        status("Recent commits");
      } catch (error) {
        status(error.message);
      }
    }

    $("gh-open").onclick = () => {
      owner = $("gh-owner").value.trim();
      repo = $("gh-repo").value.trim();
      if (owner && repo) openFolder();
    };

    $("gh-commits").onclick = commits;

    await openFolder();
  }
};
