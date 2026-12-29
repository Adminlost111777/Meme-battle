package com.example.memegame.net

import java.net.Inet4Address
import java.net.NetworkInterface

/**
 * A room code is just the host's local IP address in base 32, so no lookup server is needed.
 * Common home/hotspot addresses (192.168.x.y) fit in 4 letters, 10.x.y.z in 5, anything else in 7.
 */
object RoomCode {
    private const val ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

    fun encode(ip: String): String {
        val p = parseIp(ip) ?: error("Not an IPv4 address: $ip")
        val value = p.fold(0L) { acc, b -> acc * 256 + b }
        return when {
            p[0] == 192 && p[1] == 168 -> toBase32(value and 0xFFFF, 4)
            p[0] == 10 -> toBase32(value and 0xFFFFFF, 5)
            else -> toBase32(value, 7)
        }
    }

    /** Accepts a room code or a plain IP address. Returns an IP, or null if it is neither. */
    fun decode(input: String): String? {
        val text = input.trim().uppercase()
        if (parseIp(text) != null) return text
        val code = text.filter { it.isLetterOrDigit() }
        var v = 0L
        for (c in code) {
            val i = ALPHABET.indexOf(c)
            if (i < 0) return null
            v = v * 32 + i
        }
        val full = when (code.length) {
            4 -> if (v <= 0xFFFF) 0xC0A80000L + v else return null
            5 -> if (v <= 0xFFFFFF) 0x0A000000L + v else return null
            7 -> if (v <= 0xFFFFFFFFL) v else return null
            else -> return null
        }
        return listOf(24, 16, 8, 0).joinToString(".") { ((full shr it) and 0xFF).toString() }
    }

    private fun parseIp(s: String): List<Int>? =
        s.split(".").map { it.toIntOrNull()?.takeIf { n -> n in 0..255 } ?: return null }.takeIf { it.size == 4 }

    private fun toBase32(value: Long, length: Int): String {
        var v = value
        val out = CharArray(length)
        for (i in length - 1 downTo 0) {
            out[i] = ALPHABET[(v % 32).toInt()]
            v /= 32
        }
        return String(out)
    }

    /** This phone's Wi-Fi or hotspot address, or null if it is on neither. */
    fun localIp(): String? {
        val candidates = NetworkInterface.getNetworkInterfaces()?.toList().orEmpty()
            .filter { runCatching { it.isUp && !it.isLoopback && !it.isPointToPoint }.getOrDefault(false) }
            .filterNot { it.name.startsWith("rmnet") || it.name.startsWith("ccmni") || it.name.startsWith("tun") }
            .flatMap { nic ->
                nic.inetAddresses.toList().filterIsInstance<Inet4Address>()
                    .filter { it.isSiteLocalAddress }.map { nic.name to it.hostAddress.orEmpty() }
            }
        fun rank(name: String) = when {
            name.startsWith("wlan") -> 0
            name.startsWith("ap") || name.startsWith("swlan") || name.startsWith("softap") -> 1
            else -> 2
        }
        return candidates.minByOrNull { rank(it.first) }?.second
    }
}
