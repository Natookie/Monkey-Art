if (typeof window.ColorInputGroup === 'undefined') {
    const ColorInputGroup = (() => {
        const primaryInput = document.getElementById('primaryColorInput');
        const errorMessage = document.getElementById('errorMessage');

        const primaryHueSlider = document.getElementById('primaryHueSlider');
        const primarySatSlider = document.getElementById('primarySatSlider');
        const primaryLightSlider = document.getElementById('primaryLightSlider');
        const primaryHueValue = document.getElementById('primaryHueValue');
        const primarySatValue = document.getElementById('primarySatValue');
        const primaryLightValue = document.getElementById('primaryLightValue');
        const primaryGradient = document.querySelector('#primaryColorControls .color-preview-gradient');
        const primaryCursor = document.querySelector('#primaryColorControls .color-preview-cursor');

        if (!primaryInput) {
            console.error('ColorInputGroup: primaryColorInput not found');
            return;
        }

        let _touchMoveHandler = null;
        let _touchEndHandler = null;
        let _isDragging = false;
        let _isInitialized = false;

        const hexToRgb = (hex) => {
            const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            return result ? {
                r: parseInt(result[1], 16),
                g: parseInt(result[2], 16),
                b: parseInt(result[3], 16)
            } : null;
        };

        const rgbToHex = (r, g, b) => {
            const toHex = (x) => {
                const hex = Math.round(Math.max(0, Math.min(255, x))).toString(16);
                return hex.length === 1 ? '0' + hex : hex;
            };
            return '#' + toHex(r) + toHex(g) + toHex(b);
        };

        const rgbToHsv = (r, g, b) => {
            r /= 255;
            g /= 255;
            b /= 255;
            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            const diff = max - min;
            let h = 0,
                s = 0,
                v = max;

            if (diff !== 0) {
                s = diff / max;
                switch (max) {
                    case r:
                        h = ((g - b) / diff + (g < b ? 6 : 0)) / 6;
                        break;
                    case g:
                        h = ((b - r) / diff + 2) / 6;
                        break;
                    case b:
                        h = ((r - g) / diff + 4) / 6;
                        break;
                }
            }

            return {
                h: Math.round(h * 360),
                s: Math.round(s * 100),
                v: Math.round(v * 100)
            };
        };

        const hsvToRgb = (h, s, v) => {
            h = Math.max(0, Math.min(360, h));
            s = Math.max(0, Math.min(100, s)) / 100;
            v = Math.max(0, Math.min(100, v)) / 100;

            const c = v * s;
            const x = c * (1 - Math.abs((h / 60) % 2 - 1));
            const m = v - c;

            let r, g, b;
            if (h < 60) { r = c;
                g = x;
                b = 0; } else if (h < 120) { r = x;
                g = c;
                b = 0; } else if (h < 180) { r = 0;
                g = c;
                b = x; } else if (h < 240) { r = 0;
                g = x;
                b = c; } else if (h < 300) { r = x;
                g = 0;
                b = c; } else { r = c;
                g = 0;
                b = x; }

            return {
                r: Math.round((r + m) * 255),
                g: Math.round((g + m) * 255),
                b: Math.round((b + m) * 255)
            };
        };

        const hexToHsv = (hex) => {
            const rgb = hexToRgb(hex);
            if (!rgb) return { h: 0, s: 0, v: 100 };
            return rgbToHsv(rgb.r, rgb.g, rgb.b);
        };

        const hsvToHex = (h, s, v) => {
            const rgb = hsvToRgb(h, s, v);
            return rgbToHex(rgb.r, rgb.g, rgb.b);
        };

        const isValidHex = (hex) => {
            if (typeof ColorConverter !== 'undefined') {
                return ColorConverter.hexToRgb(hex) !== null;
            }
            return /^#[0-9A-Fa-f]{6}$/i.test(hex);
        };

        const normalizeHex = (hex) => {
            let normalized = hex.trim();
            if (!normalized.startsWith('#')) normalized = '#' + normalized;
            return normalized.toUpperCase();
        };

        const updateAppState = (hex) => {
            if (typeof AppState !== 'undefined') {
                AppState.update({ primaryColor: hex.toUpperCase() });
            }
        };

        const updateGradientBackground = (gradient, hue) => {
            if (!gradient) return;
            const h = Math.max(0, Math.min(360, hue));
            gradient.style.backgroundImage = `
                linear-gradient(to top, black, transparent),
                linear-gradient(to right, white, hsl(${h}, 100%, 50%))
            `;
            gradient.style.backgroundBlendMode = 'normal';
        };

        const updateCursorPosition = (cursor, saturation, value) => {
            if (!cursor) return;
            const satPercent = (saturation / 100) * 100;
            const valuePercent = ((100 - value) / 100) * 100;
            cursor.style.left = `${satPercent}%`;
            cursor.style.top = `${valuePercent}%`;
        };

        const updateSatGradient = (satSlider, hue, value) => {
            if (!satSlider) return;
            const h = Math.max(0, Math.min(360, hue || 0));
            const v = Math.max(0, Math.min(100, value ?? 50));
            
            const leftRgb = hsvToRgb(h, 0, v);
            const rightRgb = hsvToRgb(h, 100, v);
            
            const leftHex = rgbToHex(leftRgb.r, leftRgb.g, leftRgb.b);
            const rightHex = rgbToHex(rightRgb.r, rightRgb.g, rightRgb.b);
            
            satSlider.style.background = `linear-gradient(to right, ${leftHex}, ${rightHex})`;
            satSlider.style.backgroundImage = `linear-gradient(to right, ${leftHex}, ${rightHex})`;
        };

        const updateValueGradient = (valueSlider, hue, saturation) => {
            if (!valueSlider) return;
            const h = Math.max(0, Math.min(360, hue || 0));
            const s = Math.max(0, Math.min(100, saturation ?? 100));
            
            const leftRgb = hsvToRgb(h, s, 0);
            const rightRgb = hsvToRgb(h, s, 100);
            
            const leftHex = rgbToHex(leftRgb.r, leftRgb.g, leftRgb.b);
            const rightHex = rgbToHex(rightRgb.r, rightRgb.g, rightRgb.b);
            
            valueSlider.style.background = `linear-gradient(to right, ${leftHex}, ${rightHex})`;
            valueSlider.style.backgroundImage = `linear-gradient(to right, ${leftHex}, ${rightHex})`;
        };

        const cleanupDragPicker = () => {
            if (_touchMoveHandler) {
                document.removeEventListener('touchmove', _touchMoveHandler);
                _touchMoveHandler = null;
            }
            if (_touchEndHandler) {
                document.removeEventListener('touchend', _touchEndHandler);
                _touchEndHandler = null;
            }
            _isDragging = false;
        };

        const setupDragPicker = (gradient, cursor, satSlider, lightSlider) => {
            if (!gradient) return;

            cleanupDragPicker();

            let isMouseDragging = false;

            const updateFromDrag = (clientX, clientY) => {
                const rect = gradient.getBoundingClientRect();
                if (rect.width === 0) return;

                const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
                const y = Math.max(0, Math.min(clientY - rect.top, rect.height));

                const saturation = Math.round((x / rect.width) * 100);
                const value = Math.round(100 - (y / rect.height) * 100);

                updateCursorPosition(cursor, saturation, value);

                if (satSlider) satSlider.value = saturation;
                if (lightSlider) lightSlider.value = value;

                if (satSlider) satSlider.dispatchEvent(new Event('input'));
                if (lightSlider) lightSlider.dispatchEvent(new Event('input'));
            };

            const onMouseMove = (e) => {
                if (isMouseDragging) updateFromDrag(e.clientX, e.clientY);
            };

            const onMouseUp = () => {
                isMouseDragging = false;
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('mouseup', onMouseUp);
            };

            gradient.addEventListener('mousedown', (e) => {
                isMouseDragging = true;
                updateFromDrag(e.clientX, e.clientY);
                document.addEventListener('mousemove', onMouseMove);
                document.addEventListener('mouseup', onMouseUp);
            });

            const onTouchStart = (e) => {
                e.preventDefault();
                _isDragging = true;
                const touch = e.touches[0];
                updateFromDrag(touch.clientX, touch.clientY);
            };

            const onTouchMove = (e) => {
                if (_isDragging && e.touches[0]) {
                    e.preventDefault();
                    updateFromDrag(e.touches[0].clientX, e.touches[0].clientY);
                }
            };

            const onTouchEnd = () => {
                _isDragging = false;
            };

            gradient.addEventListener('touchstart', onTouchStart);

            _touchMoveHandler = onTouchMove;
            _touchEndHandler = onTouchEnd;

            document.addEventListener('touchmove', _touchMoveHandler, { passive: false });
            document.addEventListener('touchend', _touchEndHandler);
        };

        const initPrimaryControls = () => {
            if (!primaryHueSlider || !primarySatSlider || !primaryLightSlider) {
                console.error('Primary controls not found');
                return;
            }

            const currentHex = primaryInput.value || '#FFD700';
            const hsv = hexToHsv(currentHex);

            primaryHueSlider.value = hsv.h;
            primarySatSlider.value = hsv.s;
            primaryLightSlider.value = hsv.v;

            if (primaryHueValue) primaryHueValue.textContent = `${Math.round(hsv.h)}°`;
            if (primarySatValue) primarySatValue.textContent = `${Math.round(hsv.s)}%`;
            if (primaryLightValue) primaryLightValue.textContent = `${Math.round(hsv.v)}%`;

            updateGradientBackground(primaryGradient, hsv.h);
            updateCursorPosition(primaryCursor, hsv.s, hsv.v);
            updateSatGradient(primarySatSlider, hsv.h, hsv.v);
            updateValueGradient(primaryLightSlider, hsv.h, hsv.s);

            setupDragPicker(primaryGradient, primaryCursor, primarySatSlider, primaryLightSlider);

            primaryHueSlider.addEventListener('input', (e) => {
                const hue = parseInt(e.target.value);
                if (primaryHueValue) primaryHueValue.textContent = `${hue}°`;

                const sat = parseInt(primarySatSlider.value);
                const val = parseInt(primaryLightSlider.value);

                updateGradientBackground(primaryGradient, hue);
                updateSatGradient(primarySatSlider, hue, val);
                updateValueGradient(primaryLightSlider, hue, sat);

                const hex = hsvToHex(hue, sat, val);
                primaryInput.value = hex.toLowerCase();
                updateAppState(hex);
            });

            primarySatSlider.addEventListener('input', (e) => {
                const sat = parseInt(e.target.value);
                if (primarySatValue) primarySatValue.textContent = `${sat}%`;

                const hue = parseInt(primaryHueSlider.value);
                const val = parseInt(primaryLightSlider.value);

                updateCursorPosition(primaryCursor, sat, val);
                updateValueGradient(primaryLightSlider, hue, sat);

                const hex = hsvToHex(hue, sat, val);
                primaryInput.value = hex.toLowerCase();
                updateAppState(hex);
            });

            primaryLightSlider.addEventListener('input', (e) => {
                const val = parseInt(e.target.value);
                if (primaryLightValue) primaryLightValue.textContent = `${val}%`;

                const hue = parseInt(primaryHueSlider.value);
                const sat = parseInt(primarySatSlider.value);

                updateCursorPosition(primaryCursor, sat, val);
                updateSatGradient(primarySatSlider, hue, val);

                const hex = hsvToHex(hue, sat, val);
                primaryInput.value = hex.toLowerCase();
                updateAppState(hex);
            });

            primaryInput.addEventListener('input', (e) => {
                const value = e.target.value;
                if (isValidHex(value)) {
                    primaryInput.classList.remove('error');
                    if (errorMessage) errorMessage.classList.add('hidden');

                    const hsv = hexToHsv(value);

                    primaryHueSlider.value = hsv.h;
                    primarySatSlider.value = hsv.s;
                    primaryLightSlider.value = hsv.v;

                    if (primaryHueValue) primaryHueValue.textContent = `${Math.round(hsv.h)}°`;
                    if (primarySatValue) primarySatValue.textContent = `${Math.round(hsv.s)}%`;
                    if (primaryLightValue) primaryLightValue.textContent = `${Math.round(hsv.v)}%`;

                    updateGradientBackground(primaryGradient, hsv.h);
                    updateCursorPosition(primaryCursor, hsv.s, hsv.v);
                    updateSatGradient(primarySatSlider, hsv.h, hsv.v);
                    updateValueGradient(primaryLightSlider, hsv.h, hsv.s);

                    updateAppState(value);
                }
            });

            primaryInput.addEventListener('blur', (e) => {
                const value = e.target.value.trim();
                if (value.length > 0 && !isValidHex(value)) {
                    primaryInput.classList.add('error');
                    if (errorMessage) {
                        errorMessage.textContent = `Invalid color format: ${value}`;
                        errorMessage.classList.remove('hidden');
                    }
                } else if (value.length > 0 && isValidHex(value)) {
                    primaryInput.classList.remove('error');
                    if (errorMessage) errorMessage.classList.add('hidden');
                    const normalized = normalizeHex(value);
                    primaryInput.value = normalized;
                    updateAppState(normalized);
                }
            });
        };

        const init = () => {
            if (_isInitialized) {
                console.warn('ColorInputGroup already initialized');
                return;
            }
            _isInitialized = true;

            initPrimaryControls();

            if (typeof AppState !== 'undefined') {
                AppState.subscribe((state) => {
                    if (state.primaryColor && primaryInput.value !== state.primaryColor.toLowerCase()) {
                        primaryInput.value = state.primaryColor.toLowerCase();
                        const hsv = hexToHsv(state.primaryColor);

                        primaryHueSlider.value = hsv.h;
                        primarySatSlider.value = hsv.s;
                        primaryLightSlider.value = hsv.v;

                        if (primaryHueValue) primaryHueValue.textContent = `${Math.round(hsv.h)}°`;
                        if (primarySatValue) primarySatValue.textContent = `${Math.round(hsv.s)}%`;
                        if (primaryLightValue) primaryLightValue.textContent = `${Math.round(hsv.v)}%`;

                        updateGradientBackground(primaryGradient, hsv.h);
                        updateCursorPosition(primaryCursor, hsv.s, hsv.v);
                    }
                });
            }
        };

        const destroy = () => {
            cleanupDragPicker();
            _isInitialized = false;
        };

        return { init, destroy };
    })();

    if (typeof window !== 'undefined') {
        window.ColorInputGroup = ColorInputGroup;
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            if (typeof ColorInputGroup !== 'undefined' && ColorInputGroup.init) {
                ColorInputGroup.init();
            }
        });
    } else {
        if (typeof ColorInputGroup !== 'undefined' && ColorInputGroup.init) {
            ColorInputGroup.init();
        }
    }
}