// Web Audio 合成音效 + 简易芯片音乐音序器（零音频资源）
/** 音序器时钟对齐：掉队（切后台被节流）时不补播积压音符，直接对齐到当前时间 */
export function resyncSchedule(nextTime, now, lead = 0.075) {
    if (nextTime < now + 0.02) return now + lead;
    return nextTime;
}

export function createAudio() {
    let ctx = null;
    let master = null;
    let sfxGain = null;
    let bgmGain = null;
    let unlocked = false;
    const settings = { sfx: true, bgm: true };
    let sequencer = null;
    let pendingTrack = null;
    let currentTrack = null;
    let musicRunning = false;

    function ensure() {
        if (ctx) {
            if (ctx.state === 'suspended') ctx.resume();
            return true;
        }
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return false;
            ctx = new AC();
            master = ctx.createGain();
            master.gain.value = 0.8;
            master.connect(ctx.destination);
            sfxGain = ctx.createGain();
            sfxGain.connect(master);
            bgmGain = ctx.createGain();
            bgmGain.gain.value = 0.55;
            bgmGain.connect(master);
            return true;
        } catch (error) {
            console.warn('音频初始化失败', error);
            return false;
        }
    }

    let currentPitch = 1;
    let currentVolume = 1;

    function tone({ type = 'square', freq = 440, freqEnd = null, dur = 0.1, vol = 0.15, delay = 0, attack = 0.004, target = null }) {
        if (!ctx) return;
        freq *= currentPitch;
        if (freqEnd) freqEnd *= currentPitch;
        vol *= currentVolume;
        const t0 = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(vol, t0 + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain);
        gain.connect(target || sfxGain);
        osc.start(t0);
        osc.stop(t0 + dur + 0.03);
    }

    let noiseBuffer = null;
    function noise({ dur = 0.1, vol = 0.15, freq = 2000, q = 0.8, delay = 0, type = 'bandpass' }) {
        if (!ctx) return;
        if (!noiseBuffer) {
            noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
            const data = noiseBuffer.getChannelData(0);
            for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        }
        const t0 = ctx.currentTime + delay;
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = type;
        filter.frequency.value = freq * currentPitch;
        filter.Q.value = q;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(vol * currentVolume, t0);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(sfxGain);
        src.start(t0);
        src.stop(t0 + dur + 0.02);
    }

    const SFX = {
        jump: () => tone({ type: 'square', freq: 320, freqEnd: 640, dur: 0.12, vol: 0.1 }),
        doubleJump: () => {
            tone({ type: 'square', freq: 520, freqEnd: 900, dur: 0.1, vol: 0.09 });
            tone({ type: 'triangle', freq: 780, freqEnd: 1200, dur: 0.12, vol: 0.08, delay: 0.03 });
        },
        dash: () => {
            noise({ dur: 0.18, freq: 1400, vol: 0.16 });
            tone({ type: 'sawtooth', freq: 220, freqEnd: 90, dur: 0.16, vol: 0.07 });
        },
        land: () => noise({ dur: 0.05, freq: 500, vol: 0.08, type: 'lowpass' }),
        swingLight: () => noise({ dur: 0.07, freq: 2600, vol: 0.08 }),
        swingHeavy: () => {
            noise({ dur: 0.2, freq: 900, vol: 0.16, type: 'lowpass' });
            tone({ type: 'sawtooth', freq: 160, freqEnd: 70, dur: 0.18, vol: 0.06 });
        },
        slashLight: () => noise({ dur: 0.09, freq: 4200, vol: 0.1, q: 1.5 }),
        slashHeavy: () => {
            noise({ dur: 0.22, freq: 2200, vol: 0.18, q: 1.2 });
            tone({ type: 'triangle', freq: 900, freqEnd: 300, dur: 0.15, vol: 0.06 });
        },
        thrust: () => tone({ type: 'triangle', freq: 1100, freqEnd: 320, dur: 0.08, vol: 0.11 }),
        thrustHeavy: () => {
            tone({ type: 'sawtooth', freq: 1400, freqEnd: 260, dur: 0.16, vol: 0.1 });
            noise({ dur: 0.12, freq: 3000, vol: 0.1 });
        },
        hit: () => {
            noise({ dur: 0.08, freq: 1200, vol: 0.16 });
            tone({ type: 'square', freq: 240, freqEnd: 120, dur: 0.08, vol: 0.08 });
        },
        hitHeavy: () => {
            noise({ dur: 0.18, freq: 600, vol: 0.24, type: 'lowpass' });
            tone({ type: 'square', freq: 160, freqEnd: 60, dur: 0.16, vol: 0.12 });
        },
        kill: () => {
            noise({ dur: 0.25, freq: 800, vol: 0.2 });
            tone({ type: 'sawtooth', freq: 500, freqEnd: 80, dur: 0.25, vol: 0.1 });
        },
        block: () => {
            tone({ type: 'square', freq: 1500, freqEnd: 900, dur: 0.07, vol: 0.1 });
            noise({ dur: 0.06, freq: 5000, vol: 0.1 });
        },
        hurt: () => {
            tone({ type: 'sawtooth', freq: 320, freqEnd: 70, dur: 0.28, vol: 0.16 });
            noise({ dur: 0.12, freq: 700, vol: 0.12, type: 'lowpass' });
        },
        death: () => {
            tone({ type: 'square', freq: 440, freqEnd: 110, dur: 0.6, vol: 0.12 });
            tone({ type: 'square', freq: 330, freqEnd: 80, dur: 0.7, vol: 0.1, delay: 0.1 });
        },
        coin: () => {
            tone({ type: 'square', freq: 1046, dur: 0.06, vol: 0.08 });
            tone({ type: 'square', freq: 1568, dur: 0.14, vol: 0.08, delay: 0.06 });
        },
        potion: () => {
            tone({ type: 'sine', freq: 500, freqEnd: 800, dur: 0.15, vol: 0.1 });
            tone({ type: 'sine', freq: 700, freqEnd: 1100, dur: 0.15, vol: 0.08, delay: 0.1 });
        },
        drink: () => {
            tone({ type: 'sine', freq: 400, freqEnd: 900, dur: 0.12, vol: 0.1 });
            tone({ type: 'sine', freq: 600, freqEnd: 1200, dur: 0.14, vol: 0.08, delay: 0.08 });
        },
        checkpoint: () => [523, 659, 784, 1046].forEach((f, i) => tone({ type: 'triangle', freq: f, dur: 0.18, vol: 0.1, delay: i * 0.07 })),
        crystal: () => [784, 1046, 1318, 1568, 2093].forEach((f, i) => tone({ type: 'sine', freq: f, dur: 0.3, vol: 0.09, delay: i * 0.06 })),
        spring: () => tone({ type: 'square', freq: 180, freqEnd: 950, dur: 0.22, vol: 0.1 }),
        break: () => {
            noise({ dur: 0.2, freq: 500, vol: 0.2, type: 'lowpass' });
            noise({ dur: 0.1, freq: 1500, vol: 0.12, delay: 0.02 });
        },
        explode: () => {
            noise({ dur: 0.45, freq: 300, vol: 0.3, type: 'lowpass' });
            tone({ type: 'sine', freq: 120, freqEnd: 40, dur: 0.4, vol: 0.2 });
        },
        spike: () => tone({ type: 'sawtooth', freq: 600, freqEnd: 150, dur: 0.15, vol: 0.12 }),
        pogo: () => tone({ type: 'square', freq: 500, freqEnd: 1000, dur: 0.12, vol: 0.1 }),
        weaponBreak: () => {
            noise({ dur: 0.25, freq: 2000, vol: 0.18 });
            tone({ type: 'square', freq: 300, freqEnd: 100, dur: 0.25, vol: 0.1 });
        },
        enemyAlert: () => tone({ type: 'square', freq: 700, freqEnd: 900, dur: 0.08, vol: 0.06 }),
        enemyAttack: () => noise({ dur: 0.08, freq: 1800, vol: 0.08 }),
        bossRoar: () => {
            tone({ type: 'sawtooth', freq: 90, freqEnd: 50, dur: 0.8, vol: 0.22 });
            tone({ type: 'sawtooth', freq: 135, freqEnd: 70, dur: 0.8, vol: 0.14 });
            noise({ dur: 0.6, freq: 400, vol: 0.14, type: 'lowpass' });
        },
        bossSlam: () => {
            noise({ dur: 0.35, freq: 250, vol: 0.3, type: 'lowpass' });
            tone({ type: 'sine', freq: 90, freqEnd: 35, dur: 0.4, vol: 0.22 });
        },
        bossStunned: () => [880, 660, 440].forEach((f, i) => tone({ type: 'square', freq: f, dur: 0.12, vol: 0.08, delay: i * 0.08 })),
        crit: () => {
            tone({ type: 'sine', freq: 90, freqEnd: 32, dur: 0.35, vol: 0.3 });
            tone({ type: 'square', freq: 220, freqEnd: 70, dur: 0.2, vol: 0.14 });
            noise({ dur: 0.25, freq: 700, vol: 0.28, type: 'lowpass' });
            noise({ dur: 0.1, freq: 3500, vol: 0.12 });
        },
        bossTeleport: () => tone({ type: 'sine', freq: 1200, freqEnd: 300, dur: 0.2, vol: 0.08 }),
        clear: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone({ type: 'triangle', freq: f, dur: 0.35, vol: 0.1, delay: i * 0.1 })),
        select: () => tone({ type: 'square', freq: 880, dur: 0.05, vol: 0.06 }),
        confirm: () => {
            tone({ type: 'square', freq: 660, dur: 0.07, vol: 0.08 });
            tone({ type: 'square', freq: 990, dur: 0.12, vol: 0.08, delay: 0.07 });
        },
        deny: () => tone({ type: 'square', freq: 220, freqEnd: 180, dur: 0.15, vol: 0.08 })
    };

    // ---------- 背景音乐：16 步音序器 ----------
    const midi = n => 440 * Math.pow(2, (n - 69) / 12);
    const TRACKS = {
        forest: {
            bpm: 112,
            lead: [[72, null, 76, null, 79, null, 76, null, 74, null, 71, null, 74, null, null, null], [72, null, 76, 79, 81, null, 79, null, 76, null, 74, null, 72, null, null, null]],
            bass: [[48, null, null, 48, null, null, 55, null, 45, null, null, 45, null, null, 52, null], [48, null, null, 48, null, null, 55, null, 43, null, null, 43, null, null, 50, null]]
        },
        ruins: {
            bpm: 96,
            lead: [[69, null, 72, null, 76, 74, 72, null, 69, null, 67, null, 64, null, null, null], [69, null, 72, 76, 79, null, 76, 74, 72, null, 69, null, 67, null, null, null]],
            bass: [[45, null, null, null, 45, null, 52, null, 41, null, null, null, 41, null, 48, null], [43, null, null, null, 43, null, 50, null, 40, null, null, null, 40, null, 47, null]]
        },
        castle: {
            bpm: 132,
            lead: [[62, 65, 68, 65, 70, 68, 65, 62, 61, 64, 68, 64, 70, 68, 64, 61], [62, 65, 68, 71, 74, 71, 68, 65, 63, 67, 70, 67, 72, 70, 67, 63]],
            bass: [[38, 38, null, 38, null, 38, 45, null, 37, 37, null, 37, null, 37, 44, null], [38, 38, null, 38, null, 38, 45, null, 35, 35, null, 35, null, 35, 42, null]]
        },
        boss: {
            bpm: 150,
            lead: [[60, 63, 66, 63, 70, 66, 63, 60, 59, 62, 65, 62, 68, 65, 62, 59], [60, 63, 66, 70, 73, 70, 66, 63, 61, 64, 67, 71, 74, 71, 67, 64]],
            bass: [[36, 36, 36, null, 36, 36, 43, null, 35, 35, 35, null, 35, 35, 42, null], [36, 36, 36, null, 36, 36, 43, null, 33, 33, 33, null, 33, 33, 40, null]]
        },
        camp: {
            bpm: 84,
            lead: [[72, null, null, 76, null, null, 79, null, null, 76, null, null, 74, null, null, null], [71, null, null, 74, null, null, 76, null, null, 72, null, null, null, null, null, null]],
            bass: [[48, null, null, null, 52, null, null, null, 45, null, null, null, 43, null, null, null], [48, null, null, null, 52, null, null, null, 45, null, null, null, 43, null, null, null]]
        }
    };

    function startSequencer(name) {
        if (!ensure()) return;
        stopSequencer();
        currentTrack = name;
        musicRunning = true;
        const track = TRACKS[name] || TRACKS.forest;
        const stepDur = 60 / track.bpm / 2;
        let step = 0;
        let nextTime = ctx.currentTime + 0.1;
        sequencer = setInterval(() => {
            if (!ctx || !musicRunning) return;
            if (typeof document !== 'undefined' && document.hidden) return;
            nextTime = resyncSchedule(nextTime, ctx.currentTime);
            while (nextTime < ctx.currentTime + 0.15) {
                if (settings.bgm) {
                    const bar = Math.floor(step / 16) % track.lead.length;
                    const i = step % 16;
                    const lead = track.lead[bar][i];
                    const bass = track.bass[bar][i];
                    if (lead !== null) tone({ type: 'square', freq: midi(lead), dur: stepDur * 0.9, vol: 0.035, delay: nextTime - ctx.currentTime, target: bgmGain, attack: 0.01 });
                    if (bass !== null) tone({ type: 'triangle', freq: midi(bass), dur: stepDur * 1.6, vol: 0.07, delay: nextTime - ctx.currentTime, target: bgmGain, attack: 0.01 });
                    if (i % 4 === 0) noiseTo(bgmGain, { dur: 0.03, vol: 0.03, freq: 6000, delay: nextTime - ctx.currentTime });
                }
                nextTime += stepDur;
                step++;
            }
        }, 40);
    }

    function noiseTo(target, opts) {
        if (!ctx) return;
        if (!noiseBuffer) noise({ dur: 0.01, vol: 0.0001 });
        const t0 = ctx.currentTime + (opts.delay || 0);
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(opts.vol, t0);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
        src.connect(gain);
        gain.connect(target);
        src.start(t0);
        src.stop(t0 + opts.dur + 0.02);
    }

    function stopSequencer() {
        if (sequencer) clearInterval(sequencer);
        sequencer = null;
        musicRunning = false;
    }

    // 切后台暂停 BGM，回来重新对齐音符，避免节流造成的追帧爆音
    if (typeof document !== 'undefined' && document.addEventListener) {
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                stopSequencer();
            } else if (currentTrack && unlocked) {
                startSequencer(currentTrack);
            }
        });
    }

    return {
        /** 必须在用户手势回调中调用一次，之后才会真正创建 AudioContext */
        init() {
            unlocked = true;
            const ok = ensure();
            if (ok && pendingTrack) {
                const track = pendingTrack;
                pendingTrack = null;
                startSequencer(track);
            }
            return ok;
        },
        setSettings(next) {
            Object.assign(settings, next);
            if (bgmGain) bgmGain.gain.value = settings.bgm ? 0.55 : 0;
        },
        sfx(name, options = {}) {
            if (!settings.sfx || !unlocked) return;
            if (!ensure()) return;
            currentPitch = options.pitch ?? 1;
            currentVolume = options.volume ?? 1;
            const fn = SFX[name];
            if (fn) fn();
            currentPitch = 1;
            currentVolume = 1;
        },
        playBgm(name) {
            if (!unlocked) {
                pendingTrack = name;
                return;
            }
            startSequencer(name);
        },
        stopBgm() {
            stopSequencer();
            currentTrack = null;
            pendingTrack = null;
        },
        get ready() {
            return Boolean(ctx);
        }
    };
}
