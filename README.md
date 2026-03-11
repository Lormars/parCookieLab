# Partitioned Cookie Lab

This lab environment is designed for researching and testing partitioned cookies (CHIPS). It provides a local setup using Docker, local DNS changes, and self-signed certificates to simulate multi-domain cookie behavior across different sites.

## Prerequisites

- [Docker](https://docs.docker.com/engine/install/) and [Docker Compose](https://docs.docker.com/compose/install/)
- `sudo` access on your host machine to modify `/etc/hosts`

## Getting Started

### 1. Set up Local DNS

Run the setup script on your HOST machine to map the required lab domains to `127.0.0.1`.

```bash
sudo bash setup-host.sh
```

*This will add an entry block marked `# partitioned-cookie-lab` in your `/etc/hosts` file. It's safe to run multiple times, as it will replace the old entries.*

### 2. Start the Lab

Start the lab using the provided startup script. This script will automatically generate the required wildcard TLS certificates if they don't exist, build any necessary Docker images, and launch the containers.

```bash
bash start.sh
```

### 3. Accessing the Lab

Since the lab uses self-signed certificates, your browser won't trust them by default and will show a security warning. You have two options to securely navigate the lab:

- **Option A (Recommended for quick testing):** Launch Chrome/Chromium to ignore certificate errors in an isolated profile:

  ```bash
  chromium --ignore-certificate-errors --user-data-dir=/tmp/lab-profile https://dashboard.aaa.lab/lab.html
  ```

- **Option B:** Import the generated certificate bundle `certs/lab-ca-bundle.crt` into your browser's trusted Certificate Authorities list.

Once everything is started and certificates are accepted, you can interact with the lab via:

- **Dashboard:** [https://dashboard.aaa.lab/lab.html](https://dashboard.aaa.lab/lab.html)

## Sites Overview

The lab uses two main top-level domains to demonstrate cross-site (`aaa.lab` and `bbb.lab`) and same-site operations:

- **aaa.lab**: The primary site
  - `dashboard.aaa.lab` - Your main interface for the lab tests.
  - `xxx.aaa.lab` - Site that sets cookies.
  - `zzz.aaa.lab` - Same-site sibling to `xxx.aaa.lab` and `dashboard.aaa.lab`.
- **bbb.lab**: A cross-site domain
  - `xxx.bbb.lab` - Used for cross-site cookie echo and testing.

## Stopping the Lab

To shut down the environment running in Docker, simply run:

```bash
docker compose down
```

*(Or use the provided `stop_docker.sh` script if you prefer).*
