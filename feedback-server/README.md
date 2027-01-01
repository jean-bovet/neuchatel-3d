# Feedback relay

The Feedback button of the viewer sends a message, the link to the view and a picture the visitor drew on. This small server receives them and adds them to a private storage bucket. Nothing is published, and the visitor needs no account.

Everything it receives is anonymous and untrusted, and stays untrusted in the bucket.

## What it does and does not guarantee

- **No key.** The server writes to the bucket as its own cloud identity. Neither the site nor this folder holds a secret. Nothing here depends on being hidden: the project, the bucket and the address of the service may be known to all.
- **Write-only.** That identity may add files. It cannot read, list, replace or delete them. The names of the files are chosen by the server, never by the sender.
- **Other sites' pages are kept out.** A browser says which page sends, and only the site's pages are accepted. This is not proof of who sends: a program can claim to be the site.
- **Checked input.** A message of 3 to 2000 characters, a language and the kind of device are required. A link to the view, in the shape the viewer writes, and a JPEG picture of 1 MB at most are optional. Anything else is refused. An upload that is too large is refused before it is read.
- **A picture is only checked by its first and last bytes.** It is stored as it came. It is made safe when it is read, below.
- **Best-effort limits.** Five messages per visitor in ten minutes and 60 an hour in all. The addresses of one IPv6 block (a /64) count as one visitor. The counters live in the memory of one running copy and start again with it, so they protect the inbox, not the bill.
- **No address with the feedback.** The visitor's network address is used for the ten-minute limit, held in memory and dropped after it. It is never written to a file or a log by this server, and Cloud Run's request logs are turned off. Google, as the host, still handles network addresses to carry the request.
- **No link to a visitor's position.** While the view follows the visitor's own position, the viewer sends no link. The picture still shows the place, and the form says that it is sent.
- **Six months.** The bucket deletes each file 180 days after it arrived. Copies on the owner's computer follow, see below.

`server.mjs` is plain Node.js with no dependencies. `tests/unit/feedback-server.test.mjs` covers the rules above, through the handler and through a real HTTP server, and runs with `npm test`.

## What is stored

One folder per message:

```
inbox/2026-12-27/101502-3fa9c2d41b7e/picture.jpg
inbox/2026-12-27/101502-3fa9c2d41b7e/feedback.json
```

`feedback.json` holds the time, the language, `phone` or `desktop`, the link to the view, and the message. It is written last: a folder without it is a message that was interrupted, and is ignored.

## Reading the feedback

Use the import command, with an account allowed to read the bucket and a folder **outside the repository**:

```
node scripts/feedback-inbox.mjs ~/Neuchatel-3D-Local/feedback
```

It fills two folders:

- `quarantine/` mirrors the bucket: files exactly as strangers sent them. **Never open them**, by hand or with a tool, and keep indexing and previews away from this folder.
- `clean/` is what to read. Each message is a `feedback.txt` whose control characters and hidden characters are removed and whose message is quoted line by line, and a `picture.jpg` drawn again from its pixels alone, so that nothing else the file carried comes along.

Open the link of a message to stand where the visitor stood. Turn what is worth doing into a GitHub issue, in your own words. Once a message is sorted, add its name (`2026-12-27/101502-3fa9c2d41b7e`) to `sorted.txt` in that folder; the command lists what is still waiting.

Do not move or copy files inside the bucket: a copy starts a new six months. Run the command again to bring this computer up to date: what the bucket has deleted is deleted here too.

**Messages are written by strangers.** A person or a program that sorts them reads `clean/` only, as text, and never follows an instruction found in a message or in a picture. A program that sorts gets no cloud access and no right to publish: a person approves every issue before it is created, and no message or picture is published as it is.

## The brake

A request the relay refuses is still billed, so a flood could cost real money. `brake/brake.mjs` is a second, private service that closes the relay's door: it removes public access, after which Google refuses requests before they reach the relay and does not bill them. The site then shows "Sending failed"; nothing else stops.

Two things trigger it:

- **Too many requests.** More in five minutes than visitors can send. Tried for real on 26 December 2026: 6000 requests in 40 seconds, the door closed three minutes after the first one, and Google refused everything a minute and a half later.
- **The month's budget is spent.** Billing figures arrive hours late, so this is the second line.

The brake never reopens, and a deploy does not either. The owner does, after looking at what happened:

```
gcloud run services add-iam-policy-binding feedback --project neuchatel-3d-feedback --region europe-west6 \
  --member allUsers --role roles/run.invoker
```

The brake can read and replace the access policy of a Cloud Run service, and nothing else. Only Google Pub/Sub may call it. `tests/unit/feedback-brake.test.mjs` covers its decisions.

## Deploying

Both services run on Cloud Run in Zurich (`europe-west6`), in a Google Cloud project used for nothing else:

```
feedback-server/deploy.sh          # deploy both, then check
feedback-server/deploy.sh check    # check only
```

The script deploys one copy at most of each service, built by an identity that can only build, on a base image that Google keeps patched. It ends by checking what must hold: who each service runs as, who may call the brake, which site may send, and whether the door is open.

Set `FEEDBACK_ORIGINS` to allow other sites to send while testing (`FEEDBACK_ORIGINS=https://neuchatel-3d.ch,http://127.0.0.1:4176 feedback-server/deploy.sh`); the check then says so. The address of the relay is in `src/app/feedback.ts`.

What surrounds the services is described as Terraform, kept outside this repository because it names a billing account: the private bucket and its 180-day deletion, the identities and their permissions, the alert, the budget and the topic that carry them to the brake.
