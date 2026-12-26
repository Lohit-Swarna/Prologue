# 11. An assistant on the visitor's own key, and connections

Date: 2026-12-26

## Decision

- **The visitor brings a Claude API key.** The browser talks to Anthropic directly, so the site still needs no server, costs its owner nothing and sees no chats. Everything that worked without a key still does.
- **Keys, tokens and chats last for one tab.** All GitHub Pages sites of an account share an origin, so nothing secret goes into lasting storage or into "Download my data". The cost is connecting again each time.
- **The assistant prepares, the person decides.** It cannot apply, send mail or write to a calendar. It opens drafts and entries that are filled in. Saving a job or changing its status needs a yes on the page, which the code asks for, not the model.
- **Mail and MCP servers are never used in one chat.** An email can carry instructions for the assistant. With a server at hand it could be tricked into sending mail there. A chat's tools are chosen before it starts, and cannot change, which Claude also needs for its history.
- **MCP servers go through Anthropic's connector.** The browser could not reach most of them. It also means that their tools run without a yes for each use, so the page asks for tokens that can only read, and servers are picked for each chat.
- **Skills are SKILL.md files, plugins are Claude Code's format.** Only instructions and addresses of remote servers are taken. Hooks, commands and programs are ignored, because nothing here can run them safely.
- **Reading mail is off until the owner registers an app.** Google treats `gmail.readonly` as restricted. It is read-only, and lasts about an hour.
- **GitHub needs only a public name.** Its languages and topics become suggestions, never facts.

## What is not known

- The assistant has only been tested with a stand-in for Claude. How well it answers has not been measured.
- Text by strangers is marked as such, but no marking stops every trick. In a chat with a server, the post of a job could still try to get the profile sent there.
- Google's and Microsoft's sign-in were tested with stand-ins.
- The price shown for a chat is an estimate from Claude's list prices, and leaves out what a server's owner may charge.
