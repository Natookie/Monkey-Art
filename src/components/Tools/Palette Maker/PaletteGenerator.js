const PaletteGenerator = (() => {
    let currentColors = [];
    let lockedMap = [];
    let currentType = 'RANDOM';
    let currentSize = '8';
    let lastPrimaryColor = '';
    let isInitialized = false;
    let subscribers = [];

    const PALETTE_TYPES = {
        ANALOGOUS: { name: 'Analogous' },
        COMPLEMENTARY: { name: 'Complementary' },
        TRIADIC: { name: 'Triadic' },
        TETRADIC: { name: 'Tetradic' },
        MONOCHROMATIC: { name: 'Mono' },
        RANDOM: { name: 'Random' },
    };

    const hexToHsl = (hex) => {
        if (typeof ColorConverter !== 'undefined' && ColorConverter.hexToRgb) {
            const rgb = ColorConverter.hexToRgb(hex);
            if (rgb) {
                return ColorConverter.rgbToHsl(rgb.r, rgb.g, rgb.b);
            }
        }
        const r = parseInt(hex.slice(1, 3), 16) / 255;
        const g = parseInt(hex.slice(3, 5), 16) / 255;
        const b = parseInt(hex.slice(5, 7), 16) / 255;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        let h = 0,
            s,
            l = (max + min) / 2;
        if (max === min) {
            h = s = 0;
        } else {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r:
                    h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
                    break;
                case g:
                    h = ((b - r) / d + 2) / 6;
                    break;
                case b:
                    h = ((r - g) / d + 4) / 6;
                    break;
            }
        }
        return { h: h * 360, s: s * 100, l: l * 100 };
    };

    const hslToHex = (h, s, l) => {
        if (typeof ColorConverter !== 'undefined' && ColorConverter.hslToRgb) {
            const rgb = ColorConverter.hslToRgb(h, s, l);
            return ColorConverter.rgbToHex(rgb.r, rgb.g, rgb.b);
        }
        h = h / 360;
        s = s / 100;
        l = l / 100;
        let r, g, b;
        if (s === 0) {
            r = g = b = l;
        } else {
            const hue2rgb = (p, q, t) => {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;
                if (t < 1 / 6) return p + (q - p) * 6 * t;
                if (t < 1 / 2) return q;
                if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
                return p;
            };
            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            r = hue2rgb(p, q, h + 1 / 3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1 / 3);
        }
        const toHex = (x) => {
            const hex = Math.round(x * 255).toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        };
        return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
    };

    const getMinHueDistance = (colorCount) => {
        if (colorCount <= 4) return 60;
        if (colorCount <= 8) return 45;
        if (colorCount <= 16) return 30;
        return 20;
    };

    const isColorDistinct = (newHue, newSat, newLight, existingHsls) => {
        const minDist = getMinHueDistance(existingHsls.length + 1);
        
        for (const existing of existingHsls) {
            let hueDiff = Math.abs(newHue - existing.h);
            if (hueDiff > 180) hueDiff = 360 - hueDiff;
            
            if (hueDiff < minDist) {
                const satDiff = Math.abs(newSat - existing.s);
                const lightDiff = Math.abs(newLight - existing.l);
                if (satDiff < 15 && lightDiff < 15) {
                    return false;
                }
            }
        }
        return true;
    };

    const generateColor = (primaryHsl, type, targetHue = null, variation = 15, existingHsls = []) => {
        let newHue, newSat, newLight;
        let attempts = 0;
        const maxAttempts = 100;

        if (targetHue !== null) {
            newHue = targetHue + (Math.random() - 0.5) * variation;
        } else if (type === 'RANDOM') {
            do {
                newHue = Math.random() * 360;
                attempts++;
            } while (
                attempts < maxAttempts &&
                !isColorDistinct(newHue, 55 + Math.random() * 40, 45 + Math.random() * 40, existingHsls)
            );
            if (attempts >= maxAttempts) {
                newHue = Math.random() * 360;
            }
        } else if (type === 'ANALOGOUS') {
            const offset = (Math.random() - 0.5) * 50;
            newHue = (primaryHsl.h + offset + 360) % 360;
        } else if (type === 'COMPLEMENTARY') {
            newHue = (primaryHsl.h + 180) % 360;
        } else if (type === 'TRIADIC') {
            newHue = primaryHsl.h;
        } else if (type === 'TETRADIC') {
            const angles = [90, 180, 270];
            const baseAngle = angles[Math.floor(Math.random() * angles.length)];
            newHue = (primaryHsl.h + baseAngle + (Math.random() - 0.5) * 20 + 360) % 360;
        } else if (type === 'MONOCHROMATIC') {
            newHue = primaryHsl.h;
        } else {
            newHue = Math.random() * 360;
        }

        if (type === 'MONOCHROMATIC') {
            newSat = Math.min(95, Math.max(30, primaryHsl.s + (Math.random() - 0.5) * 50));
            newLight = Math.min(90, Math.max(15, primaryHsl.l + (Math.random() - 0.5) * 60));
        } else {
            newSat = 55 + Math.random() * 40;
            newLight = 45 + Math.random() * 40;
            if (type === 'ANALOGOUS') {
                newSat = Math.min(95, Math.max(50, primaryHsl.s + (Math.random() - 0.5) * 25));
                newLight = Math.min(85, Math.max(40, primaryHsl.l + (Math.random() - 0.5) * 25));
            } else if (type === 'COMPLEMENTARY') {
                newSat = Math.min(95, Math.max(55, primaryHsl.s + (Math.random() - 0.5) * 30));
                newLight = Math.min(80, Math.max(45, primaryHsl.l + (Math.random() - 0.5) * 25));
            }
        }

        newHue = ((newHue % 360) + 360) % 360;
        newSat = Math.min(95, Math.max(35, newSat));
        newLight = Math.min(88, Math.max(25, newLight));

        return { h: newHue, s: newSat, l: newLight };
    };

    const generateBalancedPalette = (primaryColor, type, size) => {
        const count = parseInt(size);
        const primaryHsl = hexToHsl(primaryColor);
        const colors = [primaryColor];
        const existingHsls = [{ h: primaryHsl.h, s: primaryHsl.s, l: primaryHsl.l }];

        let targetHues = [];
        if (type === 'COMPLEMENTARY') {
            const complementHue = (primaryHsl.h + 180) % 360;
            for (let i = 1; i < count; i++) {
                targetHues.push(i % 2 === 0 ? primaryHsl.h : complementHue);
            }
        } else if (type === 'TRIADIC') {
            const hues = [primaryHsl.h, (primaryHsl.h + 120) % 360, (primaryHsl.h + 240) % 360];
            for (let i = 1; i < count; i++) {
                targetHues.push(hues[i % hues.length]);
            }
        } else if (type === 'TETRADIC') {
            const hues = [
                primaryHsl.h,
                (primaryHsl.h + 90) % 360,
                (primaryHsl.h + 180) % 360,
                (primaryHsl.h + 270) % 360,
            ];
            for (let i = 1; i < count; i++) {
                targetHues.push(hues[i % hues.length]);
            }
        } else {
            targetHues = null;
        }

        for (let i = 1; i < count; i++) {
            let colorHsl;
            if (targetHues !== null) {
                colorHsl = generateColor(primaryHsl, type, targetHues[i - 1], 15, existingHsls);
            } else {
                colorHsl = generateColor(primaryHsl, type, null, 15, existingHsls);
            }
            existingHsls.push({ h: colorHsl.h, s: colorHsl.s, l: colorHsl.l });
            colors.push(hslToHex(colorHsl.h, colorHsl.s, colorHsl.l));
        }
        return colors;
    };

    const notifySubscribers = () => {
        subscribers.forEach(callback => {
            try {
                callback(currentColors, lockedMap);
            } catch (error) {
                console.error('Error in palette subscriber:', error);
            }
        });
    };

    const getPrimaryColor = () => {
        if (typeof AppState !== 'undefined') {
            const state = AppState.getState();
            return state.primaryColor || '#FFD700';
        }
        return '#FFD700';
    };

    const regenerate = (primaryColor) => {
        if (!primaryColor) {
            primaryColor = getPrimaryColor();
        }
        
        const targetCount = parseInt(currentSize);
        let freshPalette = generateBalancedPalette(primaryColor, currentType, targetCount);

        const wasLocked = lockedMap[0];
        lockedMap[0] = false;

        for (let i = 0; i < targetCount; i++) {
            if (i !== 0 && lockedMap[i] && currentColors[i] && currentColors[i] !== freshPalette[i]) {
                freshPalette[i] = currentColors[i];
            }
        }

        lockedMap[0] = wasLocked;

        currentColors = sortUnlockedColors(freshPalette, lockedMap);
        notifySubscribers();
    };

    const getColorPriority = (hex) => {
        const hsl = hexToHsl(hex);
        const isAchromatic = hsl.s < 8 || hsl.l > 98 || hsl.l < 5;
        if (isAchromatic) {
            return { isAchromatic: true, hue: 999, lightness: hsl.l, saturation: hsl.s };
        }
        return { isAchromatic: false, hue: hsl.h, lightness: hsl.l, saturation: hsl.s };
    };

    const sortAllColors = (colors) => {
        return [...colors].sort((a, b) => {
            const priorityA = getColorPriority(a);
            const priorityB = getColorPriority(b);

            if (priorityA.isAchromatic && !priorityB.isAchromatic) return 1;
            if (!priorityA.isAchromatic && priorityB.isAchromatic) return -1;

            if (priorityA.isAchromatic && priorityB.isAchromatic) {
                return priorityA.lightness - priorityB.lightness;
            }

            if (Math.abs(priorityA.hue - priorityB.hue) > 0.5) return priorityA.hue - priorityB.hue;
            if (Math.abs(priorityA.lightness - priorityB.lightness) > 0.5)
                return priorityA.lightness - priorityB.lightness;
            return priorityA.saturation - priorityB.saturation;
        });
    };

    const sortUnlockedColors = (colors, locked) => {
        const primaryColor = colors[0];
        const unlockedIndices = [];
        const unlockedValues = [];
        for (let i = 1; i < colors.length; i++) {
            if (!locked[i]) {
                unlockedIndices.push(i);
                unlockedValues.push(colors[i]);
            }
        }
        const sortedUnlocked = sortAllColors(unlockedValues);
        const newColors = [primaryColor];
        for (let i = 0; i < unlockedIndices.length; i++) {
            newColors[unlockedIndices[i]] = sortedUnlocked[i];
        }
        return newColors;
    };

    const savePaletteSessionState = () => {
        if (typeof StateManager === 'undefined') return;
        StateManager.save('paletteType', currentType);
        StateManager.save('colorCount', parseInt(currentSize, 10));
    };

    const applySessionState = (sessionState = {}) => {
        if (!sessionState || typeof sessionState !== 'object') return;
        if (typeof sessionState.paletteType === 'string' && PALETTE_TYPES[sessionState.paletteType]) {
            currentType = sessionState.paletteType;
        }
        if (typeof sessionState.colorCount !== 'undefined') {
            const count = parseInt(sessionState.colorCount, 10);
            const allowed = [4, 8, 16, 32];
            if (allowed.includes(count)) {
                currentSize = String(count);
            }
        }
    };

    const init = (sessionState = null) => {
        console.log('PaletteGenerator.init() called with:', sessionState);
        
        if (isInitialized) {
            console.log('Already initialized, returning!');
            return;
        }
        isInitialized = true;

        if (sessionState) {
            applySessionState(sessionState);
        }

        const primaryColor = getPrimaryColor();
        lastPrimaryColor = primaryColor;
        const targetCount = parseInt(currentSize);
        let initialPalette = generateBalancedPalette(primaryColor, currentType, targetCount);
        lockedMap = new Array(targetCount).fill(false);
        lockedMap[0] = true;
        currentColors = sortUnlockedColors(initialPalette, lockedMap);
        notifySubscribers();

        if (typeof AppState !== 'undefined') {
            AppState.subscribe((state) => {
                const newPrimaryColor = state.primaryColor;
                if (newPrimaryColor && newPrimaryColor !== lastPrimaryColor) {
                    console.log('Primary color changed from', lastPrimaryColor, 'to', newPrimaryColor);
                    lastPrimaryColor = newPrimaryColor;
                    regenerate(newPrimaryColor);
                }
            });
        }

        savePaletteSessionState();
    };

    const setType = (type) => {
        if (!PALETTE_TYPES[type]) return;
        currentType = type;
        lockedMap[0] = true;
        regenerate();
        savePaletteSessionState();
    };

    const setSize = (size) => {
        const allowed = [4, 8, 16, 32];
        const count = parseInt(size, 10);
        if (!allowed.includes(count)) return;
        currentSize = String(count);
        const newLocked = new Array(count).fill(false);
        newLocked[0] = true;
        for (let i = 1; i < Math.min(lockedMap.length, count); i++) {
            newLocked[i] = lockedMap[i];
        }
        lockedMap = newLocked;
        regenerate();
        savePaletteSessionState();
    };

    const toggleLock = (index) => {
        if (index <= 0 || index >= lockedMap.length) return;
        lockedMap[index] = !lockedMap[index];
        if (!lockedMap[index]) {
            currentColors = sortUnlockedColors(currentColors, lockedMap);
        }
        notifySubscribers();
    };

    const getCurrentColors = () => {
        return [...currentColors];
    };

    const getLockedMap = () => {
        return [...lockedMap];
    };

    const getType = () => currentType;
    const getSize = () => parseInt(currentSize, 10);
    const getAvailableTypes = () => Object.keys(PALETTE_TYPES);

    const subscribe = (callback) => {
        if (typeof callback === 'function') {
            subscribers.push(callback);
            callback(currentColors, lockedMap);
            return () => {
                subscribers = subscribers.filter(cb => cb !== callback);
            };
        }
        return () => {};
    };

    return {
        init,
        regenerate,
        setType,
        setSize,
        toggleLock,
        getCurrentColors,
        getLockedMap,
        getType,
        getSize,
        getAvailableTypes,
        subscribe,
        setSessionState: applySessionState,
        getSessionState() {
            return {
                paletteType: currentType,
                colorCount: parseInt(currentSize, 10),
            };
        },
        getState: () => ({
            currentType,
            currentSize,
            isInitialized,
            colors: currentColors.length
        })
    };
})();

if (typeof window !== 'undefined') {
    window.PaletteGenerator = PaletteGenerator;
}