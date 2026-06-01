# Morpheus Maverick Website + CMS

Single-page website with a simple Node.js CMS backend for editing website content, images, portfolio items, testimonials, contact details, and CMS login details.

## Run Locally

```bash
npm start
```

Website:

```text
http://localhost:3000/
```

CMS:

```text
http://localhost:3000/admin.html
```

Default CMS login:

```text
Username: admin
Password: admin123
```

CMS login details are stored in:

```text
data/cms-user.json
```

The CMS must be opened through `http://localhost:3000/admin.html`, not by directly opening `admin.html` with `file://`.

## Production Notes

For production, use a Node.js host that can run `server.js`. GitHub Pages can show the static website, but it cannot run the CMS save/upload backend.

You can override the default login on first run with environment variables:

```bash
CMS_USERNAME="your-username" CMS_PASSWORD="your-secure-password" npm start
```

After logging into the CMS, you can also update the login username and password from the admin sidebar.

## Files

```text
index.html       Frontend website
admin.html       CMS login/admin page
server.js        Local CMS backend
data/            Editable CMS JSON content
assets/          Website images and media
```
