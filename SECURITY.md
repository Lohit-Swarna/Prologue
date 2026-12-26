# Security

**Report a problem privately.** On the repository's **Security** tab, choose **Report a vulnerability**. If that button is not there, open an issue that says only that you have found a security problem, without details, and a maintainer will arrange a private way to talk.

Please do not put details, or anyone's personal data, in a public issue.

**What matters most here**
- anything that sends a CV, profile, answer or sound out of the browser
- a way for a job post, email, skill or MCP server to make the assistant change something without a yes, or to reach a key or token
- in the AI interview: a way past its limits, to its key, or to send it a prompt of your own
- in jobs by email: a way to read or change someone else's subscription, to learn who subscribed, or to send people email they did not ask for
- a job post, CV or loaded file that can run code or change the page
- a way to change the published site or its job data

**Checked so far:** [the security review](docs/decisions/0010-security-review.md), with its known weak spots. Nobody outside the project has reviewed it.

**Supported version:** the one on the live site, built from `main`.
