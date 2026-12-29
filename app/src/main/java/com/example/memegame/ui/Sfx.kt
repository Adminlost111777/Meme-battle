package com.example.memegame.ui

import android.content.Context
import android.media.AudioAttributes
import android.media.SoundPool
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin
import kotlin.random.Random

/** Sound effects, synthesised at startup so the app ships no audio files. Call the constructor off the main thread. */
class Sfx(context: Context) {
    enum class Clip { TUNG, HIT, POP, WIN }

    private val pool = SoundPool.Builder().setMaxStreams(5)
        .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).build()).build()

    private val ids = Clip.entries.associateWith { clip ->
        val f = File(context.cacheDir, "sfx_${clip.name}.wav")
        f.writeBytes(wav(render(clip)))
        pool.load(f.path, 1)
    }

    fun play(clip: Clip, volume: Float = 1f, rate: Float = 1f) {
        pool.play(ids.getValue(clip), volume, volume, 1, 0, rate)
    }

    fun release() = pool.release()

    private fun drum(t: Double, hz: Double) =
        if (t < 0) 0.0 else sin(2 * PI * (hz * t + 6 * (1 - exp(-t * 30)))) * exp(-t * 14)

    private fun render(clip: Clip): ShortArray {
        val noise = Random(7)
        val seconds = when (clip) { Clip.TUNG -> 1.0; Clip.HIT -> .16; Clip.POP -> .1; Clip.WIN -> 1.0 }
        return ShortArray((seconds * RATE).toInt()) { i ->
            val t = i.toDouble() / RATE
            val v = when (clip) {
                Clip.TUNG -> drum(t, 150.0) + drum(t - .24, 150.0) + drum(t - .48, 115.0)
                Clip.HIT -> (noise.nextDouble(-1.0, 1.0) * .6 + sin(2 * PI * 110 * t)) * exp(-t * 32) * .7
                Clip.POP -> sin(2 * PI * (500 + 5000 * t) * t) * exp(-t * 40) * .6
                Clip.WIN -> listOf(523.0, 659.0, 784.0, 1047.0).withIndex().sumOf { (n, hz) ->
                    val u = t - n * .13
                    if (u < 0) 0.0 else (sin(2 * PI * hz * u) + .3 * sin(4 * PI * hz * u)) * exp(-u * 5) * .3
                }
            }
            (v.coerceIn(-1.0, 1.0) * 28_000).toInt().toShort()
        }
    }

    private fun wav(pcm: ShortArray): ByteArray {
        val size = pcm.size * 2
        val b = ByteBuffer.allocate(44 + size).order(ByteOrder.LITTLE_ENDIAN)
        b.put("RIFF".toByteArray()).putInt(36 + size).put("WAVEfmt ".toByteArray())
        b.putInt(16).putShort(1).putShort(1).putInt(RATE).putInt(RATE * 2).putShort(2).putShort(16)
        b.put("data".toByteArray()).putInt(size)
        pcm.forEach { b.putShort(it) }
        return b.array()
    }

    private companion object { const val RATE = 22_050 }
}
