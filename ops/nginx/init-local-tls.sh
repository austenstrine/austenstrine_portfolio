#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cert_dir="$script_dir/certs"
site="local.austenstrine.dev"
crm="crm.local.austenstrine.dev"
cdn="cdn.local.austenstrine.dev"
loopback_ip="127.0.0.1"
crt_path="$cert_dir/$site.crt"
key_path="$cert_dir/$site.key"

mkdir -p "$cert_dir"

# Default-route IPv4, not Docker bridges. Empty when the host has no LAN address.
detect_lan_ipv4() {
	local src
	src="$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for (i = 1; i <= NF; i++) if ($i == "src") { print $(i + 1); exit }}')"
	if [[ -n "$src" && "$src" != "$loopback_ip" ]]; then
		printf '%s\n' "$src"
	fi
}

lan_ip="$(detect_lan_ipv4)"

cert_covers() {
	[[ -f "$crt_path" && -f "$key_path" ]] || return 1
	local text san
	text="$(openssl x509 -in "$crt_path" -noout -text 2>/dev/null || true)"
	[[ "$text" == *"$site"* && "$text" == *"$crm"* && "$text" == *"$cdn"* ]] || return 1
	san="$(openssl x509 -in "$crt_path" -noout -ext subjectAltName 2>/dev/null || true)"
	[[ "$san" == *"IP Address:$loopback_ip"* ]] || return 1
	if [[ -n "$lan_ip" ]]; then
		[[ "$san" == *"IP Address:$lan_ip"* ]] || return 1
	fi
}

if ! cert_covers; then
	rm -f "$crt_path" "$key_path"
	mkcert_names=("$site" "$crm" "$cdn" "$loopback_ip")
	san="DNS:$site,DNS:$crm,DNS:$cdn,IP:$loopback_ip"
	if [[ -n "$lan_ip" ]]; then
		mkcert_names+=("$lan_ip")
		san+=",IP:$lan_ip"
	fi
	if command -v mkcert >/dev/null 2>&1; then
		mkcert -cert-file "$crt_path" -key-file "$key_path" "${mkcert_names[@]}"
	else
		openssl req -x509 -nodes -newkey rsa:2048 \
			-keyout "$key_path" \
			-out "$crt_path" \
			-days 825 \
			-subj "/CN=$site" \
			-addext "subjectAltName=$san"
		echo "Created self-signed certificate for $site, $crm, and $cdn at $cert_dir" >&2
		echo "Install mkcert for a browser-trusted local certificate." >&2
	fi
fi

missing_hosts=()
for host in "$site" "$crm" "$cdn"; do
	if ! getent hosts "$host" >/dev/null 2>&1 && ! grep -Eq "^[^#]*[[:space:]]$host([[:space:]]|$)" /etc/hosts 2>/dev/null; then
		missing_hosts+=("$host")
	fi
done
if ((${#missing_hosts[@]} > 0)); then
	echo "Add these names to /etc/hosts (required for local TLS hostnames):" >&2
	echo "  127.0.0.1  ${missing_hosts[*]}" >&2
fi
