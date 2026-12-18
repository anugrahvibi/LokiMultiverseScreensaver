function unit(x) {
    return Math.max(0, Math.min(1, x));
}

function tabAt(width, x, y) {
    const dx = x - (width - 520);
    return dx < 0 || dx > 280 || y < 54 || y > 110 ? -1 : Number(dx >= 140);
}

// The clock belongs to the screen, not a tab. Changing views never resets a collision.
function initialState() {
    return {load:0, heat:0, ram:0, gpu:0, motion:0, clock:0, wait:0.78, age:10, pair:7};
}

function advance(s, values, dt) {
    const blend = 1 - Math.exp(-dt / 8);
    s.load += (unit(((values[0] || 0)-2)/28)-s.load)*blend;
    s.heat += (unit(((values[3] || 0)-50)/35)-s.heat)*blend;
    s.ram += (unit(((values[1] || 0)-50)/50)-s.ram)*blend;
    s.gpu += (unit((values[2] || 0)/100)-s.gpu)*blend;
    s.motion += dt*(1+.18*s.load);
    s.clock += dt;
    s.age += dt;
    if (s.age >= 10) {
        // 60% autonomous, 40% driven by memory pressure and CPU temperature.
        s.wait += dt*(.6 + .4*(s.ram+s.heat)/2)/18;
        if (s.wait >= 1) {
            s.age = 0;
            s.startMotion = s.motion;
            s.wait = 0;
            s.pair = 3 + (s.pair + 10) % 36;
        }
    }
}

function collision(s) {
    const a=s.age;
    const blink=unit((a-2)/3);
    return {
        id:s.pair,
        active:a<10,
        merge:unit(a/2)*unit((9-a)/2),
        flash:1-.84*Math.pow(Math.sin(blink*3*Math.PI),2),
        second:1-unit(a-5)+unit((a-7)/3),
        pulse:unit((a-1)/4),
        intensity:unit(a)*unit((8-a)/3),
        label:a<2?'CONVERGING':a<5?'COLLISION':a<7?'SIGNAL LOST':'RESTORING'
    };
}

function power(battery,status,t) {
    const warning=battery<=20 && status==='Discharging';
    return { warning:warning, charging:status==='Charging',
        color: battery<10?'#ff5741':'#ffa636',
        pulse: warning ? .55+.45*Math.cos(t*(battery<10?1.7:.85)):0,
        dim: isFinite(battery)? .18*unit((50-battery)/30):0 };
}

function draw(c, W, H, s, values, status, online, tree) {
    const t=s.clock,motion=s.motion,load=s.load,heat=s.heat;
    const energy=power(values[4],status,t), warning=energy.warning;
    const event=collision(s);
    const mid = (H - 54) / 2;
    const gold = '#ffc265', white = '#fff2ca', rust = '#ea6b32', dim = '#b07a42', tau = 2 * Math.PI;
    function line(x, y, X, Y, color, width = 1) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(X, Y);
        c.stroke();
    }
    function box(x, y, w, h, color) {
        c.strokeStyle = color;
        c.lineWidth = 1.6;
        c.strokeRect(x, y, w, h);
    }
    function text(s, x, y, size, color = gold, align = 'left') {
        c.fillStyle = color;
        c.textAlign = align;
        c.font = 'bold ' + size + 'px "Liberation Mono",monospace';
        c.fillText(s, x, y);
    }
    const random = n => {
        let v = Math.sin(n * 183.73 + 1) * 13871;
        return v - Math.floor(v);
    };

    let span = (H - 350) * .365, L = 70, R = W - 70, B = H - 180;
    c.fillStyle = "#140d08";
    c.fillRect(0, 0, W, H);

    text('T E M P O R A L   D I V I S I O N', 435, 89, 17);
    const tabs = W - 520;
    box(tabs, 54, 280, 56, dim);
    c.fillStyle = gold;
    c.fillRect(tabs + (tree ? 140 : 0), 54, 140, 56);
    text('TIMELINE', tabs + 70, 89, 19, tree ? gold : '#140d08', 'center');
    text('TREE', tabs + 210, 89, 19, tree ? '#140d08' : gold, 'center');
    text(online ? 'ONLINE' : 'OFFLINE', R, warning ? 76 : 89, 19, online ? gold : rust, 'right');
    if (warning)
        text('LOW BATTERY', R, 102, 16, energy.color, 'right');
    else if (energy.charging)
        text('CHARGING', R, 111, 14, '#86ecd8', 'right');
    line(L, 128, R, 128, gold, 3);
    line(L, 135, R, 135, dim);
    line(L, B, R, B, gold, 3);
    line(L, B - 7, R, B - 7, dim);
    c.save();
    c.beginPath();
    c.rect(L, 137, R - L, B - 146);
    c.clip();
    if (tree) {
        drawTree(c, L, R, 146, B - 48, s, event, energy);
    } else {
        for (let x = L; x < R; x += 32) {
            line(x, 138, x, 145 + ((x - L) % 160 === 0 ? 8 : 0), dim);
            line(x, B - 9, x, B - 16 - ((x - L) % 160 === 0 ? 8 : 0), dim);
            if ((x - L) % 160 === 0)
                line(x, 160, x, B - 24, '#251b11');
        }
        for (let side of [-1, 1]) {
            let y = mid + side * span;
            line(L, y, R, y, '#36180b', 8);
            line(L, y, R, y, rust, 2);
            text(side < 0 ? 'MAX  +01.00' : 'MIN  −01.00', L + 10, y + (side < 0 ? -13 : 24), 15, rust);
        }
        const axis = x => mid + 9 * Math.sin(x * .009 - t * .32) + 4 * Math.sin(x * .018 - t * .44);
        function trace(fn, a, b, color, w) {
            c.beginPath();
            c.moveTo(a, fn(a));
            for (let x = a; x < b; x += 5)
                c.lineTo(x, fn(x));
            c.lineTo(b, fn(b));
            c.strokeStyle = color;
            c.lineWidth = w;
            c.stroke();
        }
        // Choose a permanent branch at event onset and keep its moving root.
        const direction = event.id % 2 ? 1 : -1;
        const ageAt = (n, i, time) => (time / 95 + random(n) * .045 + i / 14) % 1;
        let selected = -1, nearest = Infinity;
        if (event.active) {
            const target = .30 + .23 * (event.id / 40);
            for (let i = 0; i < 14; i++) {
                if (i % 3 === 0) continue;
                const distance = Math.abs(ageAt(i + direction * 80, i, s.startMotion) - target);
                if (distance < nearest) {
                    selected = i;
                    nearest = distance;
                }
            }
        }
        for (let side of [-1, 1])
            for (let i = 0; i < 14; i++) {
                let n = i + side * 80, age = ageAt(n, i, motion);
                let x0 = L - 240 + age * (R - L + 250), len = 180 + random(n + 1) * 260;
                let stop = len * Math.min(1, age * 8), amp = span * (.27 + random(n + 3) * .59 + .34 * heat);
                let branch = x => {
                    let u = (x - x0) / len;
                    return axis(x) + side * amp * (u * u * (1.7 - .7 * u) + .06 * u * Math.sin(u * 9 + n + t * .25));
                };
                c.globalAlpha = (i % 3 === 0 ? 1-(1-load)*(1-s.ram) : 1) * Math.min(1, age * 12, (1 - age) * 9) * (.52 + .48 * random(n + 6));
                trace(branch, x0, x0 + stop, 'rgba(255,144,25,0.15)', 7);
                if (side === direction && i === selected) {
                    // A feathered front follows the exact amber path. Its fork shares
                    // the same tangent at the root and rejoins without a hard cut.
                    const ease = v => { const u = unit(v); return u*u*(3-2*u); };
                    const front = ease(s.age / 2.6) * ease((10 - s.age) / 2.5);
                    const tip = x0 + (stop + 50) * front;
                    const end = Math.min(tip, x0 + stop);
                    const mask = c.createLinearGradient(tip - 44, 0, tip + 2, 0);
                    mask.addColorStop(0, '#ff5032');
                    mask.addColorStop(.65, '#ff8550');
                    mask.addColorStop(1, gold);
                    trace(branch, x0, x0 + stop, mask, 2.2);
                    const alpha = c.globalAlpha;
                    const glow = c.createLinearGradient(tip - 50, 0, tip + 1, 0);
                    // Two gentle red pulses over the three-second collision.
                    const pulse = Math.sin(2 * Math.PI * unit((s.age - 2) / 3)) ** 2;
                    glow.addColorStop(0, 'rgb(255,' + Math.round(64 + 32 * pulse) + ',34)');
                    glow.addColorStop(1, 'rgba(255,64,34,0)');
                    c.globalAlpha = (.85 + .15 * pulse) * ease(s.age / .5);
                    trace(branch, x0, end, glow, 3);
                    c.globalAlpha *= .22 + .16 * pulse;
                    trace(branch, x0, end, glow, 10);
                    const split = (1 - ease(event.merge)) * event.second;
                    if (split > 0) {
                        const forkPath = x => branch(x) - side * span * .32 * split * ((x-x0)/len)**2;
                        c.globalAlpha = .88 * ease(split * 3) * front;
                        trace(forkPath, x0, end, glow, 2.3);
                    }
                    c.globalAlpha = alpha;
                } else {
                    trace(branch, x0, x0 + stop, gold, 2.2);
                }
                let fork = x0 + len * .43;
                if (stop > len * .43) {
                    const alpha = c.globalAlpha;
                    c.globalAlpha *= unit((.6 + .45 * load - random(n + 5)) * 10);
                    trace(x => branch(fork) + side * (x - fork) * .18 + 6 * Math.sin((x - fork) * .023), fork, x0 + stop, dim, 1.5);
                    c.globalAlpha = alpha;
                }
                if (i % 4 === 1 && stop > len * .68) {
                    let x = x0 + len * .68, y = branch(x);
                    c.fillStyle = '#382315';
                    c.fillRect(x - 7, y - 7, 14, 14);
                    box(x - 7, y - 7, 14, 14, gold);
                    text('E-' + (side > 0 ? 2 : 1) + String(i).padStart(2, '0'), x + 14, y + 5, 14);
                }
            }
        c.globalAlpha = 1;
        for (let [w, col] of [[24, 'rgba(255,144,33,0.09)'], [12, 'rgba(255,175,48,0.22)'], [6, 'rgba(255,204,116,0.5)'], [3.5, white]])
            trace(axis, L, R, col, w);
        if (s.gpu > .001) {
            for (let j = 0; j < 3; j++) {
                const head = L + ((motion / 10 + j / 3) % 1) * (R - L);
                const pulse = c.createLinearGradient(head - 120, 0, head, 0);
                pulse.addColorStop(0, 'rgba(83,250,255,0)');
                pulse.addColorStop(.72, '#53faff');
                pulse.addColorStop(1, 'rgba(83,250,255,0)');
                c.globalAlpha = s.gpu * unit((R - head) / 60);
                trace(axis, Math.max(L, head - 120), head, pulse, 6);
            }
            c.globalAlpha = 1;
        }
        let x = L + ((t / 48 + .38) % 1) * (R - L);
        c.beginPath();
        c.arc(x, axis(x), 13, 0, tau);
        c.strokeStyle = gold;
        c.lineWidth = 2;
        c.stroke();
    }
    if(energy.dim>0){
        c.globalAlpha=energy.dim;
        c.fillStyle='#140d08';
        c.fillRect(L,137,R-L,B-146);
    }
    if(energy.charging){
        const f=(motion/8)%1, y=B-10-f*(B-150);
        c.globalAlpha=.65*Math.sin(Math.PI*f);
        for(const edge of [L+6,R-6])
            line(edge,y,edge,Math.min(B-10,y+45),'#86ecd8',4);
    }
    if(warning){
        c.globalAlpha=energy.pulse;
        line(L,B-10,R,B-10,energy.color,4);
    }
    c.restore();
    let bw = (R - L - 4 * 32) / 5;
    for (let i = 0; i < 5; i++) {
        const x = L + i * (bw + 32), v = Math.round(values[i]);
        const color = i === 4 && warning ? energy.color : gold;
        text('0' + (i + 1) + ' ' + ['CPU', 'RAM', 'GPU', 'TEMP', 'BAT'][i], x, B + 42, 21, white);
        text(isFinite(v) ? v + (i === 3 ? '°C' : '%') : '--', x + bw, B + 42, 21, color, 'right');
        box(x, B + 56, bw, 18, dim);
        c.fillStyle = color;
        for (let j = 3; j < (bw - 7) * unit(v / 100); j += 8)
            c.fillRect(x + j, B + 59, 5, 12);
    }
    line(L, B + 96, R, B + 96, gold, 2);
    const d = new Date();
    text(Qt.formatDate(d, 'dddd').toUpperCase(), L, H - 43, 19);
    if(event.active)
        text('E-'+(100+event.id)+' / '+(101+event.id)+'   '+event.label,W/2,H-43,18,'#ff946a','center');
    else text(tree ? 'ELARA   /   TREE OVERVIEW   •   02' : 'ELARA   /   TIME SERIES   •   01', W / 2, H - 43, 16, dim, 'center');
    text(Qt.formatDateTime(d, 'dd/MM/yyyy   hh:mm:ss'), R, H - 43, 21, white, 'right');
}

// Stable endpoints, a shared waist and travelling ripples along the crown.
function drawTree(c, L, R, top, bottom, s, event, energy) {
    const t=s.motion,load=s.load,heat=s.heat;
    const w = R - L, h = bottom - top, center = (L + R) / 2;
    const count = 43;
    c.lineWidth = 1;
    c.strokeStyle = '#53311b';
    c.beginPath();
    for (let j = 1; j < 10; j++) {
        const y = top + h * j / 10;
        c.moveTo(L, y);
        c.lineTo(R, y);
    }
    for (let j = -9; j <= 9; j++) {
        const x = center + j * w / 20;
        c.moveTo(x, top);
        c.bezierCurveTo(x - j * 7, top + h * .38, x - j * 7, bottom - h * .35, x, bottom);
    }
    c.stroke();
    c.fillStyle = '#d89346';
    c.fillRect(L, top, w, 2);
    c.fillRect(L, bottom, w, 2);
    c.font = 'bold 13px "Liberation Mono"';
    c.textAlign = 'center';
    const waist=.117+.026*heat-.047*s.ram;
    const target=center+((event.id+.5)/21-1)*w*waist;
    for (let i = 0; i < count; i++) {
        const paired=event.active && (i===event.id || i===event.id+1);
        const merge=paired?event.merge:0;
        const fade=paired?event.flash*(i===event.id?1:event.second):1;
        const u = i / (count - 1) * 2 - 1, phase = t * .55 + i * 1.8;
        const edge = center + u * w * .483;
        const natural=center+u*w*waist+8*Math.sin(t*.37+u*2);
        const x=natural+(target-natural)*merge;
        const base = bottom - h * (.14 + .09 * Math.abs(u) + .018 * Math.sin(i * 2));
        const neck = top + h * (.45 + .05 * Math.cos(i * .43)*(1-merge));
        const bend = edge + 12 * Math.sin(phase);
        const wave = (1-merge)*(6 + load * 12) * Math.sin(phase + 1);
        const accent = paired ? "#ff5149" : i % 11 === 3 ? '#86ecd8' : i % 9 === 1 ? '#f56160' : '#ffbc46';
        c.beginPath();
        c.moveTo(edge, bottom);
        c.bezierCurveTo(edge, bottom - h * .1, x, base + h * .12, x, base);
        c.bezierCurveTo(x, base - h * .08, x + wave, neck + h * .11, x + wave, neck);
        c.bezierCurveTo(x + wave, top + h * .29, bend, top + h * .37, bend, top + h * .18);
        c.bezierCurveTo(bend, top + h * .10, edge - wave, top + h * .12, edge, top);
        c.strokeStyle = accent;
        c.globalAlpha = fade*(paired ? .17+.3*event.intensity:.17);
        c.lineWidth = 10;
        c.stroke();
        c.globalAlpha = fade*(.84 + .15 * Math.sin(t * .7 + i));
        c.lineWidth = 2.6 + load * 1.2 + (paired?2*event.intensity:0);
        c.stroke();
        // Reuse the actual path so the pulse follows every curve.
        if(paired || (s.gpu>.001 && i%6===0) || (energy.charging && i%11===3)){
            const f=paired?event.pulse:(t/(i%6===0?6:10)+i*.27)%1;
            const y=bottom-h*f;
            const beam=c.createLinearGradient(0,y-60,0,y+60);
            beam.addColorStop(0,'transparent');
            beam.addColorStop(.5,paired?'#fff3ca':'#52ffff');
            beam.addColorStop(1,'transparent');
            c.strokeStyle=beam;
            c.globalAlpha=fade*(paired?event.intensity:Math.max(i%6===0?s.gpu:0,energy.charging ? .65:0));
            c.lineWidth=6;
            c.stroke();
        }
        c.globalAlpha = 1;
        c.strokeStyle=accent;
        c.beginPath();
        c.arc(edge, bottom, 5, 0, Math.PI * 2);
        c.fillStyle = '#140d08';
        c.fill();
        c.lineWidth = 2;
        c.stroke();
        c.fillStyle = accent;
        c.fillText(String(100 + i), edge, bottom + 23);
    }
}
