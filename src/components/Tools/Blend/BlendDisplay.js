class BlendDisplay {
    constructor(options = {}) {
        this.id = options.id || `blend-display-${Math.random().toString(36).substr(2, 9)}`;
        this.blends = options.blends || [];
        this.emptyMessage = options.emptyMessage || 'No blend generated yet';
        this.onChange = options.onChange || null;

        this.primaryColor = options.primaryColor || '#FFD700';
        this.blendColor = options.blendColor || '#0028ff';
        this.blendCount = options.blendCount || 5;

        // HSV state
        this.currentHue = 0;
        this.currentSat = 0;
        this.currentVal = 0;

        this.createElements();
        this.attachSliderEvents();

        this.initializeGradients();
        this.updateBlends();
    }

    createElements() {
        this.container = document.createElement('div');
        this.container.className = 'blend-display';

        this.createToolbar();
        this.createContentArea();
    }

    createToolbar() {
        const toolbar = document.createElement('div');
        toolbar.className = 'blend-toolbar';

        const mainRow = document.createElement('div');
        mainRow.className = 'blend-main-row';

        const colorBox = this.createColorBox();
        mainRow.appendChild(colorBox);

        const slidersPanel = this.createSlidersPanel();
        mainRow.appendChild(slidersPanel);

        toolbar.appendChild(mainRow);

        const countRow = this.createCountRow();
        toolbar.appendChild(countRow);

        this.container.appendChild(toolbar);

        this.colorSwatch = colorBox.querySelector('.blend-color-swatch');
        this.colorHexSpan = colorBox.querySelector('.blend-color-hex');
        this.pickerInput = colorBox.querySelector('.blend-hidden-picker');
    }

    createColorBox() {
        const box = document.createElement('div');
        box.className = 'blend-color-box';

        const label = document.createElement('span');
        label.className = 'blend-color-box-label';
        label.textContent = 'Blend';

        const swatch = document.createElement('div');
        swatch.className = 'blend-color-swatch';
        swatch.style.backgroundColor = this.blendColor;

        const hex = document.createElement('span');
        hex.className = 'blend-color-hex';
        hex.textContent = this.blendColor.toUpperCase();

        const picker = document.createElement('input');
        picker.type = 'color';
        picker.className = 'blend-hidden-picker';
        picker.value = this.blendColor;

        swatch.addEventListener('click', () => {
            picker.click();
        });

        picker.addEventListener('input', (e) => {
            const newColor = e.target.value;
            this.updateBlendColor(newColor);
        });

        box.appendChild(label);
        box.appendChild(swatch);
        box.appendChild(hex);
        box.appendChild(picker);

        return box;
    }

    createSlidersPanel() {
        const panel = document.createElement('div');
        panel.className = 'blend-sliders-panel';

        const hsv = this.hexToHsv(this.blendColor);
        this.currentHue = hsv.h;
        this.currentSat = hsv.s;
        this.currentVal = hsv.v;

        const hueRow = this.createSliderRow('H', 0, 360, this.currentHue, 'hue', '°');
        const satRow = this.createSliderRow('S', 0, 100, this.currentSat, 'sat', '%');
        const valRow = this.createSliderRow('V', 0, 100, this.currentVal, 'value', '%');

        panel.appendChild(hueRow);
        panel.appendChild(satRow);
        panel.appendChild(valRow);

        this.hueSliderEl = hueRow.querySelector('input');
        this.satSliderEl = satRow.querySelector('input');
        this.valSliderEl = valRow.querySelector('input');
        this.hueValueEl = hueRow.querySelector('.blend-slider-row-value');
        this.satValueEl = satRow.querySelector('.blend-slider-row-value');
        this.valValueEl = valRow.querySelector('.blend-slider-row-value');

        return panel;
    }

    createSliderRow(label, min, max, value, type, unit) {
        const row = document.createElement('div');
        row.className = 'blend-slider-row';

        const labelSpan = document.createElement('span');
        labelSpan.className = 'blend-slider-row-label';
        labelSpan.textContent = label;

        const sliderWrapper = document.createElement('div');
        sliderWrapper.className = 'blend-slider-wrapper';

        const slider = document.createElement('input');
        slider.type = 'range';
        slider.className = `blend-slider-compact ${type}`;
        slider.min = min;
        slider.max = max;
        slider.step = 1;
        slider.value = value;

        sliderWrapper.appendChild(slider);

        const valueSpan = document.createElement('span');
        valueSpan.className = 'blend-slider-row-value';
        valueSpan.textContent = `${value}${unit}`;

        row.appendChild(labelSpan);
        row.appendChild(sliderWrapper);
        row.appendChild(valueSpan);

        return row;
    }

    createCountRow() {
        const row = document.createElement('div');
        row.className = 'blend-count-row';

        const label = document.createElement('span');
        label.className = 'blend-count-label';
        label.textContent = 'Steps';

        const sliderWrapper = document.createElement('div');
        sliderWrapper.className = 'blend-slider-wrapper';

        const slider = document.createElement('input');
        slider.type = 'range';
        slider.className = 'blend-count-slider-compact';
        slider.min = 3;
        slider.max = 10;
        slider.step = 1;
        slider.value = this.blendCount;

        sliderWrapper.appendChild(slider);

        const valueSpan = document.createElement('span');
        valueSpan.className = 'blend-count-value-compact';
        valueSpan.textContent = this.blendCount;

        slider.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            valueSpan.textContent = value;
            this.blendCount = value;
            this.updateBlends();
        });

        row.appendChild(label);
        row.appendChild(sliderWrapper);
        row.appendChild(valueSpan);

        this.countSlider = slider;
        this.countValue = valueSpan;

        return row;
    }

    initializeGradients() {
        const hsv = { h: this.currentHue, s: this.currentSat, v: this.currentVal };
        this.updateSliderGradients(hsv);
    }

    attachSliderEvents() {
        if (this.hueSliderEl) {
            this.hueSliderEl.addEventListener('input', (e) => {
                const newHue = parseInt(e.target.value);
                this.currentHue = newHue;
                if (this.hueValueEl) this.hueValueEl.textContent = `${newHue}°`;

                this.updateSatGradient(this.currentHue, this.currentVal);
                
                const newColor = this.hsvToHex(newHue, this.currentSat, this.currentVal);
                this.updateBlendColorFromSliders(
                    newColor,
                    newHue,
                    this.currentSat,
                    this.currentVal,
                );
            });
        }

        if (this.satSliderEl) {
            this.satSliderEl.addEventListener('input', (e) => {
                const newSat = parseInt(e.target.value);
                this.currentSat = newSat;
                if (this.satValueEl) this.satValueEl.textContent = `${newSat}%`;

                this.updateValueGradient(this.currentHue, newSat);

                const newColor = this.hsvToHex(this.currentHue, newSat, this.currentVal);
                this.updateBlendColorFromSliders(
                    newColor,
                    this.currentHue,
                    newSat,
                    this.currentVal,
                );

                this.updateSliderGradients({ h: this.currentHue, s: newSat, v: this.currentVal });
            });
        }

        if (this.valSliderEl) {
            this.valSliderEl.addEventListener('input', (e) => {
                const newVal = parseInt(e.target.value);
                this.currentVal = newVal;
                if (this.valValueEl) this.valValueEl.textContent = `${newVal}%`;

                this.updateSatGradient(this.currentHue, newVal);

                const newColor = this.hsvToHex(this.currentHue, this.currentSat, newVal);
                this.updateBlendColorFromSliders(
                    newColor,
                    this.currentHue,
                    this.currentSat,
                    newVal,
                );
            });
        }
    }

    updateSatGradient(hue, value) {
        if (!this.satSliderEl) return;
        const h = Math.max(0, Math.min(360, hue || 0));
        const v = Math.max(0, Math.min(100, value ?? 50));
        
        const leftRgb = this.hsvToRgb(h, 0, v);
        const rightRgb = this.hsvToRgb(h, 100, v);
        
        const leftHex = this.rgbToHex(leftRgb.r, leftRgb.g, leftRgb.b);
        const rightHex = this.rgbToHex(rightRgb.r, rightRgb.g, rightRgb.b);
        
        this.satSliderEl.style.background = `linear-gradient(to right, ${leftHex}, ${rightHex})`;
    }

    updateValueGradient(hue, saturation) {
        if (!this.valSliderEl) return;
        const h = Math.max(0, Math.min(360, hue || 0));
        const s = Math.max(0, Math.min(100, saturation ?? 100));
        
        const leftRgb = this.hsvToRgb(h, s, 0);
        const rightRgb = this.hsvToRgb(h, s, 100);
        
        const leftHex = this.rgbToHex(leftRgb.r, leftRgb.g, leftRgb.b);
        const rightHex = this.rgbToHex(rightRgb.r, rightRgb.g, rightRgb.b);
        
        this.valSliderEl.style.background = `linear-gradient(to right, ${leftHex}, ${rightHex})`;
    }

    updateSliderGradients(hsv) {
        this.updateSatGradient(hsv.h, hsv.v);
        this.updateValueGradient(hsv.h, hsv.s);
    }

    updateBlendColor(newColor) {
        const hsv = this.hexToHsv(newColor);

        if (hsv.s === 0 && this.currentHue !== undefined && this.currentHue > 0) {
            hsv.h = this.currentHue;
        }

        this.currentHue = hsv.h;
        this.currentSat = hsv.s;
        this.currentVal = hsv.v;
        this.blendColor = newColor;

        if (this.colorSwatch) {
            this.colorSwatch.style.backgroundColor = newColor;
            if (this.colorHexSpan) this.colorHexSpan.textContent = newColor.toUpperCase();
        }
        if (this.pickerInput) this.pickerInput.value = newColor;

        if (this.hueSliderEl && this.hueSliderEl.value != this.currentHue) {
            this.hueSliderEl.value = this.currentHue;
            if (this.hueValueEl) this.hueValueEl.textContent = `${this.currentHue}°`;
        }
        if (this.satSliderEl && this.satSliderEl.value != this.currentSat) {
            this.satSliderEl.value = this.currentSat;
            if (this.satValueEl) this.satValueEl.textContent = `${this.currentSat}%`;
        }
        if (this.valSliderEl && this.valSliderEl.value != this.currentVal) {
            this.valSliderEl.value = this.currentVal;
            if (this.valValueEl) this.valValueEl.textContent = `${this.currentVal}%`;
        }

        this.updateSliderGradients({
            h: this.currentHue,
            s: this.currentSat,
            v: this.currentVal,
        });

        this.updateBlends();
    }

    updateBlendColorFromSliders(newColor, hue, sat, val) {
        this.currentHue = hue;
        this.currentSat = sat;
        this.currentVal = val;
        this.blendColor = newColor;

        if (this.colorSwatch) {
            this.colorSwatch.style.backgroundColor = newColor;
            if (this.colorHexSpan) this.colorHexSpan.textContent = newColor.toUpperCase();
        }
        if (this.pickerInput) this.pickerInput.value = newColor;

        this.updateSliderGradients({ h: hue, s: sat, v: val });

        this.updateBlends();
    }

    // Color conversion methods
    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result
            ? {
                  r: parseInt(result[1], 16),
                  g: parseInt(result[2], 16),
                  b: parseInt(result[3], 16),
              }
            : { r: 0, g: 0, b: 0 };
    }

    rgbToHex(r, g, b) {
        const toHex = (x) => {
            const hex = Math.max(0, Math.min(255, x)).toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        };
        return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    }

    rgbToHsv(r, g, b) {
        r /= 255;
        g /= 255;
        b /= 255;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const diff = max - min;
        let h = 0, s = 0, v = max;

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
    }

    hsvToRgb(h, s, v) {
        h = Math.max(0, Math.min(360, h));
        s = Math.max(0, Math.min(100, s)) / 100;
        v = Math.max(0, Math.min(100, v)) / 100;

        const c = v * s;
        const x = c * (1 - Math.abs((h / 60) % 2 - 1));
        const m = v - c;

        let r, g, b;
        if (h < 60) { r = c; g = x; b = 0; }
        else if (h < 120) { r = x; g = c; b = 0; }
        else if (h < 180) { r = 0; g = c; b = x; }
        else if (h < 240) { r = 0; g = x; b = c; }
        else if (h < 300) { r = x; g = 0; b = c; }
        else { r = c; g = 0; b = x; }

        return {
            r: Math.round((r + m) * 255),
            g: Math.round((g + m) * 255),
            b: Math.round((b + m) * 255)
        };
    }

    hexToHsv(hex) {
        const rgb = this.hexToRgb(hex);
        if (!rgb) return { h: 0, s: 0, v: 100 };
        return this.rgbToHsv(rgb.r, rgb.g, rgb.b);
    }

    hsvToHex(h, s, v) {
        const rgb = this.hsvToRgb(h, s, v);
        return this.rgbToHex(rgb.r, rgb.g, rgb.b);
    }

    getHueFromHex(hex) {
        return this.hexToHsv(hex).h;
    }

    getSatFromHex(hex) {
        return this.hexToHsv(hex).s;
    }

    getLightFromHex(hex) {
        return this.hexToHsv(hex).v;
    }

    calculateBlends() {
        const blends = [];
        const steps = this.blendCount;

        for (let i = 0; i < steps; i++) {
            const ratio = steps > 1 ? i / (steps - 1) : 0;
            const blendedColor = this.blendColors(this.primaryColor, this.blendColor, ratio);
            const percentage = Math.round(ratio * 100);
            blends.push({ hex: blendedColor, percentage });
        }

        return blends;
    }

    blendColors(color1, color2, ratio) {
        const rgb1 = this.hexToRgb(color1);
        const rgb2 = this.hexToRgb(color2);

        const r = Math.round(rgb1.r * (1 - ratio) + rgb2.r * ratio);
        const g = Math.round(rgb1.g * (1 - ratio) + rgb2.g * ratio);
        const b = Math.round(rgb1.b * (1 - ratio) + rgb2.b * ratio);

        return this.rgbToHex(r, g, b);
    }

    updateBlends() {
        this.blends = this.calculateBlends();
        this.render();

        if (this.onChange) {
            this.onChange({
                blends: this.blends,
                primaryColor: this.primaryColor,
                blendColor: this.blendColor,
                blendCount: this.blendCount,
            });
        }
    }

    createContentArea() {
        this.contentArea = document.createElement('div');
        this.contentArea.className = 'blend-display-content';
        this.container.appendChild(this.contentArea);
    }

    render() {
        if (!this.contentArea) return;
        this.contentArea.innerHTML = '';

        if (!this.blends || this.blends.length === 0) {
            const emptyState = document.createElement('p');
            emptyState.className = 'empty-state';
            emptyState.textContent = this.emptyMessage;
            this.contentArea.appendChild(emptyState);
        } else {
            const hexColors = this.blends.map((item) => item.hex);

            if (typeof ColorBoxFactory !== 'undefined' && ColorBoxFactory.renderMany) {
                ColorBoxFactory.renderMany(this.contentArea, hexColors);
                this.addPercentageLabels();
                this.setupColorBoxHandlers(hexColors);
            } else {
                this.renderFallbackColorBoxes(hexColors);
            }
        }
    }

    addPercentageLabels() {
        const colorBoxes = this.contentArea.querySelectorAll('.color-box-display');
        colorBoxes.forEach((box, index) => {
            if (index < this.blends.length) {
                let label = box.querySelector('.blend-percentage-label');
                if (!label) {
                    label = document.createElement('div');
                    label.className = 'blend-percentage-label';
                    box.appendChild(label);
                }
                label.textContent = `${this.blends[index].percentage}%`;
            }
        });
    }

    setupColorBoxHandlers(hexColors) {
        const colorBoxes = this.contentArea.querySelectorAll('.color-box-display');
        colorBoxes.forEach((box, index) => {
            const swatch = box.querySelector('.color-box-swatch');
            if (swatch) {
                const hex = hexColors[index];
                box.dataset.hex = hex;

                const newSwatch = swatch.cloneNode(true);
                swatch.parentNode.replaceChild(newSwatch, swatch);

                newSwatch.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    if (typeof ClipboardService !== 'undefined') {
                        await ClipboardService.copyToClipboard(hex, { feedback: true });
                    } else {
                        try {
                            await navigator.clipboard.writeText(hex);
                            if (typeof Toast !== 'undefined') {
                                Toast.success(`${hex.toUpperCase()} copied!`, 1000);
                            }
                        } catch (error) {
                            console.error('Copy failed:', error);
                        }
                    }
                });
            }
        });
    }

    renderFallbackColorBoxes(hexColors) {
        hexColors.forEach((color, index) => {
            const wrapper = document.createElement('div');
            wrapper.className = 'color-box-display';
            wrapper.dataset.hex = color;

            const swatch = document.createElement('button');
            swatch.className = 'color-box-swatch';
            swatch.style.backgroundColor = color;
            swatch.setAttribute('aria-label', `Copy ${color}`);

            const hexLabel = document.createElement('span');
            hexLabel.className = 'color-box-label';
            hexLabel.textContent = color.toUpperCase();

            const percentageLabel = document.createElement('div');
            percentageLabel.className = 'blend-percentage-label';
            percentageLabel.textContent = `${this.blends[index].percentage}%`;

            wrapper.appendChild(swatch);
            wrapper.appendChild(hexLabel);
            wrapper.appendChild(percentageLabel);
            this.contentArea.appendChild(wrapper);

            swatch.addEventListener('click', async (e) => {
                e.stopPropagation();
                if (typeof ClipboardService !== 'undefined') {
                    await ClipboardService.copyToClipboard(color, { feedback: true });
                } else {
                    try {
                        await navigator.clipboard.writeText(color);
                        if (typeof Toast !== 'undefined') {
                            Toast.success(`${color.toUpperCase()} copied!`, 1000);
                        }
                    } catch (error) {
                        console.error('Copy failed:', error);
                    }
                }
            });
        });
    }

    setPrimaryColor(color) {
        if (!color || color === this.primaryColor) return;
        this.primaryColor = color;
        this.updateBlends();
    }

    setBlendColor(color) {
        if (!color || color === this.blendColor) return;
        this.updateBlendColor(color);
    }

    setBlendCount(count) {
        count = Math.max(3, Math.min(10, count));
        if (count === this.blendCount) return;
        this.blendCount = count;

        if (this.countSlider) this.countSlider.value = count;
        if (this.countValue) this.countValue.textContent = count;

        this.updateBlends();
    }

    getBlends() {
        return this.blends;
    }

    getElement() {
        return this.container;
    }

    destroy() {
        if (this.container && this.container.parentNode) {
            this.container.parentNode.removeChild(this.container);
        }
    }

    getCurrentColors() {
        return this.blends.map((blend) => blend.hex) || [];
    }
}

if (typeof window !== 'undefined') {
    window.BlendDisplay = BlendDisplay;
}