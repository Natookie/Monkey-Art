class PaletteDisplay {
    constructor(options = {}) {
        this.id = options.id || `palette-display-${Math.random().toString(36).substring(2, 9)}`;
        this.colors = options.colors || [];
        this.lockedMap = options.lockedMap || [];
        this.emptyMessage = options.emptyMessage || 'No palette generated yet';
        this.onSwatchClick = null;
        this.onLockToggle = null;

        this.generator = options.generator || null;
        this.containerElement = options.containerElement || null;

        this._typeSelect = null;
        this._sizeSlider = null;
        this._regenerateBtn = null;

        this.createElements();
        if (this.generator) {
            this.generator.subscribe((colors, lockedMap) => {
                this.colors = colors || [];
                this.lockedMap = lockedMap || [];
                this.render();
            });
        }
    }

    createElements() {
        if (this.containerElement) {
            this.container = this.containerElement;
            this.container.innerHTML = '';
            this.container.style.width = '100%';
            this.container.style.boxSizing = 'border-box';
        } else {
            this.container = document.createElement('div');
            this.container.id = this.id;
            this.container.className = 'palette-display';
            this.container.style.width = '100%';
            this.container.style.boxSizing = 'border-box';
        }

        if (this.generator) {
            this.createToolbar();
        }

        this.gridContainer = document.createElement('div');
        this.gridContainer.className = 'palette-grid-container';
        this.gridContainer.style.width = '100%';
        this.gridContainer.style.boxSizing = 'border-box';
        this.container.appendChild(this.gridContainer);

        this.render();
    }

    createToolbar() {
        this.toolbar = document.createElement('div');
        this.toolbar.className = 'palette-toolbar';
        this.toolbar.style.width = '100%';
        this.toolbar.style.boxSizing = 'border-box';

        const leftSide = document.createElement('div');
        leftSide.className = 'toolbar-left';

        const rightSide = document.createElement('div');
        rightSide.className = 'toolbar-right';

        const dropdownWrapper = document.createElement('div');
        dropdownWrapper.className = 'palette-dropdown-wrapper';

        this._typeSelect = document.createElement('select');
        this._typeSelect.className = 'palette-type-select';
        this._typeSelect.id = 'palette-type-select';
        this._typeSelect.setAttribute('aria-label', 'Palette type selector');

        const types = this.generator ? this.generator.getAvailableTypes() : [];
        const typeNames = {
            ANALOGOUS: 'Analogous',
            COMPLEMENTARY: 'Complementary',
            TRIADIC: 'Triadic',
            TETRADIC: 'Tetradic',
            MONOCHROMATIC: 'Mono',
            RANDOM: 'Random',
        };

        types.forEach((key) => {
            const option = document.createElement('option');
            option.value = key;
            option.textContent = typeNames[key] || key;
            this._typeSelect.appendChild(option);
        });

        if (this.generator) {
            this._typeSelect.value = this.generator.getType();
        }

        const arrowSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        arrowSvg.setAttribute('class', 'dropdown-arrow');
        arrowSvg.setAttribute('width', '14');
        arrowSvg.setAttribute('height', '14');
        arrowSvg.setAttribute('viewBox', '0 0 24 24');
        arrowSvg.setAttribute('fill', 'none');
        arrowSvg.setAttribute('stroke', 'currentColor');
        arrowSvg.setAttribute('stroke-width', '2');
        arrowSvg.setAttribute('stroke-linecap', 'round');
        arrowSvg.setAttribute('stroke-linejoin', 'round');

        const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
        polyline.setAttribute('points', '6 9 12 15 18 9');
        arrowSvg.appendChild(polyline);

        dropdownWrapper.appendChild(this._typeSelect);
        dropdownWrapper.appendChild(arrowSvg);

        let isOpen = false;
        this._typeSelect.addEventListener('mousedown', () => {
            isOpen = !isOpen;
            if (isOpen) dropdownWrapper.classList.add('open');
            else dropdownWrapper.classList.remove('open');
        });
        this._typeSelect.addEventListener('blur', () => {
            isOpen = false;
            dropdownWrapper.classList.remove('open');
        });

        this._typeSelect.addEventListener('change', (e) => {
            if (this.generator) {
                this.generator.setType(e.target.value);
            }
            isOpen = false;
            dropdownWrapper.classList.remove('open');
        });

        const sizeContainer = document.createElement('div');
        sizeContainer.className = 'palette-size-slider-container';

        const sizeLabel = document.createElement('label');
        sizeLabel.className = 'palette-size-label';
        sizeLabel.setAttribute('for', 'palette-size-slider');
        sizeLabel.textContent = 'Color count';

        const sliderWrapper = document.createElement('div');
        sliderWrapper.className = 'palette-slider-wrapper';

        this._sizeSlider = document.createElement('input');
        this._sizeSlider.type = 'range';
        this._sizeSlider.className = 'palette-size-slider';
        this._sizeSlider.id = 'palette-size-slider';
        this._sizeSlider.min = 0;
        this._sizeSlider.max = 3;
        this._sizeSlider.step = 1;
        this._sizeSlider.setAttribute('aria-label', 'Number of colors: 4, 8, 16, or 32');

        const sizeValues = [4, 8, 16, 32];
        const currentSize = this.generator ? this.generator.getSize() : 8;
        const currentIndex = sizeValues.indexOf(currentSize);
        this._sizeSlider.value = currentIndex >= 0 ? currentIndex : 1;

        const tickContainer = document.createElement('div');
        tickContainer.className = 'palette-slider-ticks';

        sizeValues.forEach((value, idx) => {
            const tick = document.createElement('span');
            tick.className = 'palette-slider-tick';
            tick.textContent = value;
            tick.dataset.value = value;
            tick.dataset.index = idx;
            tick.setAttribute('role', 'button');
            tick.setAttribute('tabindex', '0');
            tick.setAttribute('aria-label', `${value} colors`);

            const handleTickClick = () => {
                this._sizeSlider.value = idx;
                updateSliderBackground(this._sizeSlider, idx, sizeValues.length);
                updateActiveTick(idx);
                if (this.generator) {
                    this.generator.setSize(value);
                }
            };
            tick.addEventListener('click', handleTickClick);
            tick.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleTickClick();
                }
            });
            tickContainer.appendChild(tick);
        });

        const updateSliderBackground = (slider, value, max) => {
            const percent = (value / (max - 1)) * 100;
            slider.style.background = `linear-gradient(to right, 
                var(--accent-primary, #f0ad4e) 0%, 
                var(--accent-primary, #f0ad4e) ${percent}%,
                var(--bg-tertiary, #e0e0e0) ${percent}%,
                var(--bg-tertiary, #e0e0e0) 100%
            )`;
        };

        const updateActiveTick = (activeIndex) => {
            document.querySelectorAll('.palette-slider-tick').forEach((tick, i) => {
                if (i === activeIndex) tick.classList.add('active');
                else tick.classList.remove('active');
            });
        };

        this._sizeSlider.addEventListener('input', (e) => {
            const idx = parseInt(e.target.value);
            updateSliderBackground(this._sizeSlider, idx, sizeValues.length);
            updateActiveTick(idx);
            if (this.generator) {
                this.generator.setSize(sizeValues[idx]);
            }
        });

        updateSliderBackground(this._sizeSlider, currentIndex >= 0 ? currentIndex : 1, sizeValues.length);
        updateActiveTick(currentIndex >= 0 ? currentIndex : 1);

        sliderWrapper.appendChild(this._sizeSlider);
        sizeContainer.appendChild(sizeLabel);
        sizeContainer.appendChild(sliderWrapper);
        sizeContainer.appendChild(tickContainer);

        this._regenerateBtn = document.createElement('button');
        this._regenerateBtn.className = 'palette-regenerate-btn';
        this._regenerateBtn.innerHTML = '<i class="fas fa-sync-alt"></i>';
        this._regenerateBtn.title = 'Regenerate palette';
        this._regenerateBtn.setAttribute('aria-label', 'Regenerate palette');

        this._regenerateBtn.addEventListener('click', (e) => {
            e.preventDefault();
            this._regenerateBtn.classList.add('rotating');
            setTimeout(() => {
                this._regenerateBtn.classList.remove('rotating');
            }, 300);
            if (this.generator) {
                this.generator.regenerate();
            }
        });

        leftSide.appendChild(dropdownWrapper);
        leftSide.appendChild(sizeContainer);
        rightSide.appendChild(this._regenerateBtn);

        this.toolbar.appendChild(leftSide);
        this.toolbar.appendChild(rightSide);

        this.container.appendChild(this.toolbar);
    }

    render() {
        if (!this.gridContainer) return;
        this.gridContainer.innerHTML = '';

        if (!this.colors || this.colors.length === 0) {
            const emptyState = document.createElement('p');
            emptyState.className = 'empty-state';
            emptyState.textContent = this.emptyMessage;
            emptyState.style.cssText = `
                text-align: center;
                padding: var(--spacing-xl);
                color: var(--text-muted);
                font-size: var(--font-size-base);
            `;
            this.gridContainer.appendChild(emptyState);
            return;
        }

        const grid = document.createElement('div');
        grid.className = 'palette-grid';
        grid.style.cssText = `
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 6px;
            padding: 4px;
            width: 100%;
            box-sizing: border-box;
            align-items: start;
        `;

        const primaryColor = this.colors[0] || '#FFD700';
        const primaryHex = primaryColor.toUpperCase();

        this.colors.forEach((color, index) => {
            const wrapper = document.createElement('div');
            wrapper.className = 'color-box-display';
            wrapper.dataset.index = index;
            wrapper.dataset.hex = color;
            wrapper.style.width = '100%';

            const isLocked = this.lockedMap && this.lockedMap[index];
            const isPrimary = color.toUpperCase() === primaryHex;

            if (isLocked) wrapper.classList.add('locked');
            if (isPrimary) wrapper.classList.add('primary-color');

            const swatch = document.createElement('button');
            swatch.className = 'color-box-swatch';
            swatch.style.backgroundColor = color;
            swatch.setAttribute('aria-label', `Copy ${color}`);

            const hexLabel = document.createElement('span');
            hexLabel.className = 'color-box-label';
            hexLabel.textContent = color.toUpperCase();

            swatch.addEventListener('click', async (e) => {
                e.stopPropagation();
                if (typeof ClipboardService !== 'undefined') {
                    await ClipboardService.copyToClipboard(color, { feedback: true });
                } else {
                    try {
                        await navigator.clipboard.writeText(color);
                        if (typeof Toast !== 'undefined') {
                            Toast.success(`${color} copied!`, 1000);
                        }
                    } catch (err) {
                        console.error('Copy failed:', err);
                    }
                }
                if (this.onSwatchClick) {
                    this.onSwatchClick(color, index);
                }
            });

            wrapper.appendChild(swatch);
            wrapper.appendChild(hexLabel);

            if (this.generator && this.generator.toggleLock) {
                const actions = document.createElement('div');
                actions.className = 'color-box-actions';

                const lockBtn = document.createElement('button');
                lockBtn.className = 'color-action-btn lock-btn';
                lockBtn.innerHTML = isLocked ? '<i class="fas fa-lock"></i>' : '<i class="fas fa-lock-open"></i>';
                lockBtn.title = isLocked ? 'Unlock color' : 'Lock color';
                lockBtn.setAttribute('aria-label', isLocked ? 'Unlock color' : 'Lock color');
                
                if (isLocked) {
                    lockBtn.style.color = '#ff6b6b';
                } else {
                    lockBtn.style.color = '#ffd700';
                }

                lockBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (this.generator) {
                        this.generator.toggleLock(index);
                    }
                    if (this.onLockToggle) {
                        this.onLockToggle(index);
                    }
                });

                actions.appendChild(lockBtn);
                wrapper.appendChild(actions);
            }

            grid.appendChild(wrapper);
        });

        this.gridContainer.appendChild(grid);
    }

    setColors(colors, lockedMap = []) {
        this.colors = colors || [];
        this.lockedMap = lockedMap || [];
        this.render();
    }

    updatePalette(colors, lockedMap = []) {
        this.colors = colors || [];
        this.lockedMap = lockedMap || [];
        this.render();
    }

    onSwatch(callback) {
        this.onSwatchClick = callback;
    }

    onLock(callback) {
        this.onLockToggle = callback;
    }

    getElement() {
        return this.container;
    }

    getCurrentColors() {
        return this.colors || [];
    }

    getLockedMap() {
        return this.lockedMap || [];
    }

    destroy() {
        if (this.container && this.container.parentNode) {
            this.container.parentNode.removeChild(this.container);
        }
    }
}

if (typeof window !== 'undefined') {
    window.PaletteDisplay = PaletteDisplay;
}