#!/usr/bin/env bash
# Run ONCE, as root, on a fresh Ubuntu 24.04 VPS:   bash 1-secure-server.sh
# It creates your own admin user, moves your SSH key to it, turns off root and password
# logins, and switches on the firewall, attacker bans, automatic updates and swap.
set -euo pipefail

NEWUSER="${1:-kingsley}"
say() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }

[ "$(id -u)" -eq 0 ] || { echo "Run this as root (you are logged in as $(id -un))."; exit 1; }
if [ ! -s /root/.ssh/authorized_keys ]; then
  echo "STOP: no SSH key is installed for root yet."
  echo "This script turns off password logins, so without a key you would be locked out."
  echo "Do step 2 of the guide first (put your key on the server), then run this again."
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
export NEEDRESTART_MODE=a

say "Updating the system (this takes a few minutes)"
apt-get update -y
apt-get upgrade -y -o Dpkg::Options::=--force-confold
apt-get install -y ufw fail2ban unattended-upgrades

say "Creating the user '$NEWUSER'"
if id "$NEWUSER" >/dev/null 2>&1; then
  echo "User already exists, keeping it."
else
  echo "Choose a long password for $NEWUSER and press Enter at the other questions."
  adduser "$NEWUSER"
fi
usermod -aG sudo "$NEWUSER"

say "Moving your SSH key to '$NEWUSER'"
install -d -m 700 -o "$NEWUSER" -g "$NEWUSER" "/home/$NEWUSER/.ssh"
cp /root/.ssh/authorized_keys "/home/$NEWUSER/.ssh/authorized_keys"
chown "$NEWUSER:$NEWUSER" "/home/$NEWUSER/.ssh/authorized_keys"
chmod 600 "/home/$NEWUSER/.ssh/authorized_keys"

say "Locking down SSH (no root login, no passwords, keys only)"
cat > /etc/ssh/sshd_config.d/00-hardening.conf <<CONF
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
LoginGraceTime 20
AllowUsers $NEWUSER
CONF
sshd -t
systemctl restart ssh

say "Firewall: only SSH, web and HTTPS are open"
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

say "Fail2ban: banning addresses that keep guessing"
cat > /etc/fail2ban/jail.local <<CONF
[DEFAULT]
bantime = 1h
findtime = 10m
maxretry = 4

[sshd]
enabled = true
CONF
systemctl enable fail2ban
systemctl restart fail2ban

say "Automatic security updates"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<CONF
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
CONF

say "Swap (2 GB safety memory)"
if swapon --show | grep -q .; then
  echo "Swap already exists, skipping."
else
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

mkdir -p /var/www
chown "$NEWUSER:$NEWUSER" /var/www

say "Done. Do NOT close this window yet."
echo "Open a SECOND Command Prompt window and test:   ssh $NEWUSER@<your-vps-ip>"
echo "If that logs in, close the root window and continue with the guide."
[ -f /var/run/reboot-required ] && echo "Tip: the server also wants a restart. After the test works, run: sudo reboot"
true
