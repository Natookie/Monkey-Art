const app = {
    restoredSessionState: false,
    sessionState: {},
    _saveTimeout: null,

    init() {
        this.restoreSessionState();
        this.setupSelectionPrevention();
        this.initializeComponents();
        this.setupModeSwitch();
        this.syncPrimaryColorWithBlend();
        this.verifyGenerators();
        this.setupGlobalEventListeners();
        this.showRestoreNotification();
    },

    restoreSessionState() {
        if (typeof StateManager === 'undefined') {
            console.warn('StateManager unavailable for session restore');
            return;
        }

        const sessionState = StateManager.getAll();
        if (!sessionState || Object.keys(sessionState).length === 0) {
            return;
        }

        this.sessionState = sessionState;
        this.restoredSessionState = true;

        const initialData = {};

        if (typeof sessionState.primaryColor === 'string') {
            initialData.primaryColor = sessionState.primaryColor;
            const primaryInput = document.getElementById('primaryColorInput');
            if (primaryInput) {
                primaryInput.value = sessionState.primaryColor;
            }
        }

        if (typeof sessionState.mode === 'string') {
            initialData.mode = sessionState.mode;
        }

        if (typeof AppState !== 'undefined') {
            AppState.initialize(initialData);
        }

        if (typeof PaletteGenerator !== 'undefined' && PaletteGenerator.setSessionState) {
            PaletteGenerator.setSessionState({
                paletteType: sessionState.paletteType,
                colorCount: sessionState.colorCount,
            });
        }

        if (typeof BlendGenerator !== 'undefined' && BlendGenerator.setSessionState) {
            BlendGenerator.setSessionState({
                blendColor1: sessionState.blendColor1,
                blendColor2: sessionState.blendColor2,
                blendStepCount: sessionState.blendStepCount,
            });
        }

        if (typeof ShadeDisplay !== 'undefined' && ShadeDisplay.setSessionState) {
            ShadeDisplay.setSessionState({
                shadesHueShift: sessionState.shadesHueShift,
                shadesSkyLight: sessionState.shadesSkyLight,
                shadesSkyColor: sessionState.shadesSkyColor,
            });
        }
    },

    showRestoreNotification() {
        if (this.restoredSessionState && typeof Toast !== 'undefined') {
            Toast.success('Previous session state has been restored', 2000);
        }
    },

    saveSessionState() {
        if (this._saveTimeout) {
            cancelAnimationFrame(this._saveTimeout);
        }

        this._saveTimeout = requestAnimationFrame(() => {
            this._saveTimeout = null;
            this._performSaveSessionState();
        });
    },

    _performSaveSessionState() {
        if (typeof StateManager === 'undefined') {
            return;
        }

        if (typeof AppState !== 'undefined') {
            const state = AppState.getState();
            if (typeof state.mode === 'string') {
                StateManager.save('mode', state.mode);
            }
            if (typeof state.primaryColor === 'string') {
                StateManager.save('primaryColor', state.primaryColor);
            }
        }

        if (typeof PaletteGenerator !== 'undefined' && PaletteGenerator.getSessionState) {
            const paletteState = PaletteGenerator.getSessionState();
            if (paletteState) {
                if (typeof paletteState.paletteType === 'string') {
                    StateManager.save('paletteType', paletteState.paletteType);
                }
                if (typeof paletteState.colorCount !== 'undefined') {
                    StateManager.save('colorCount', paletteState.colorCount);
                }
            }
        }

        if (window.__exploreDisplay && typeof window.__exploreDisplay.getSessionState === 'function') {
            const exploreState = window.__exploreDisplay.getSessionState();
            if (exploreState) {
                if (typeof exploreState.exploreCategory === 'string') {
                    StateManager.save('exploreCategory', exploreState.exploreCategory);
                }
                if (typeof exploreState.exploreSearch === 'string') {
                    StateManager.save('exploreSearch', exploreState.exploreSearch);
                }
                if (typeof exploreState.explorePage === 'number') {
                    StateManager.save('explorePage', exploreState.explorePage);
                }
            }
        }

        if (window.__savedListWidget && typeof window.__savedListWidget.getSortState === 'function') {
            const sortState = window.__savedListWidget.getSortState();
            if (sortState) {
                if (typeof sortState.sortBy === 'string') {
                    StateManager.save('sortBy', sortState.sortBy);
                }
                if (typeof sortState.sortAscending === 'boolean') {
                    StateManager.save('sortAscending', sortState.sortAscending);
                }
            }
        }

        if (typeof BlendGenerator !== 'undefined' && BlendGenerator.getSessionState) {
            const blendState = BlendGenerator.getSessionState();
            if (blendState) {
                if (typeof blendState.blendColor1 === 'string') {
                    StateManager.save('blendColor1', blendState.blendColor1);
                }
                if (typeof blendState.blendColor2 === 'string') {
                    StateManager.save('blendColor2', blendState.blendColor2);
                }
                if (typeof blendState.blendStepCount === 'number') {
                    StateManager.save('blendStepCount', blendState.blendStepCount);
                }
            }
        }

        if (typeof ShadeDisplay !== 'undefined' && ShadeDisplay.getSessionState) {
            const shadeState = ShadeDisplay.getSessionState();
            if (shadeState) {
                if (typeof shadeState.shadesHueShift !== 'undefined') {
                    StateManager.save('shadesHueShift', shadeState.shadesHueShift);
                }
                if (typeof shadeState.shadesSkyLight !== 'undefined') {
                    StateManager.save('shadesSkyLight', shadeState.shadesSkyLight);
                }
                if (typeof shadeState.shadesSkyColor === 'string') {
                    StateManager.save('shadesSkyColor', shadeState.shadesSkyColor);
                }
            }
        }
    },

    setupSelectionPrevention() {
        document.addEventListener('selectstart', (e) => {
            if (
                e.target?.classList?.contains('allow-select') ||
                e.target?.tagName === 'INPUT' ||
                e.target?.tagName === 'TEXTAREA'
            ) {
                return;
            }
            e.preventDefault();
        });
    },

    initializeComponents() {
        if (typeof NotificationManager !== 'undefined' && NotificationManager.init) {
            NotificationManager.init({
                container: 'body',
                maxActive: 3,
                autoDismissTime: 3000,
            });
        }

        if (typeof PaletteGenerator !== 'undefined' && PaletteGenerator.init) {
            console.log('Initializing PaletteGenerator...');
            
            PaletteGenerator.init({
                paletteType: this.sessionState.paletteType || 'RANDOM',
                colorCount: parseInt(this.sessionState.colorCount, 10) || 8
            });
        } else {
            console.warn('PaletteGenerator not loaded');
        }

        const paletteContainer = document.getElementById('paletteDisplay');
        if (paletteContainer) {
            paletteContainer.innerHTML = '';
            if (typeof PaletteGenerator !== 'undefined' && typeof PaletteDisplay !== 'undefined') {
                console.log('Creating PaletteDisplay...');
                const paletteDisplay = new PaletteDisplay({
                    generator: PaletteGenerator,
                    emptyMessage: 'Generate a palette using the controls above'
                });
                paletteContainer.appendChild(paletteDisplay.getElement());
                window.__paletteDisplay = paletteDisplay;
                console.log('PaletteDisplay mounted successfully');
            } else {
                paletteContainer.innerHTML = `
                    <div class="empty-state-icon">
                        <i class="fas fa-palette"></i>
                        <p>Palette generator loading...</p>
                    </div>
                `;
                console.warn('PaletteDisplay not loaded, showing fallback');
            }
        }

        if (typeof ExploreDisplay !== 'undefined') {
            console.log('Initializing ExploreDisplay...');
            const exploreContainer = document.getElementById('exploreDisplay');
            if (exploreContainer) {
                exploreContainer.innerHTML = '';
                const exploreDisplay = new ExploreDisplay({
                    sessionState: {
                        exploreCategory: this.sessionState.exploreCategory || 'all',
                        exploreSearch: this.sessionState.exploreSearch || '',
                        explorePage: parseInt(this.sessionState.explorePage, 10) || 1,
                    },
                });

                exploreDisplay.onUse((colors) => {
                    if (colors && colors.length > 0) {
                        const primaryInput = document.getElementById('primaryColorInput');
                        if (primaryInput) {
                            primaryInput.value = colors[0];
                            primaryInput.dispatchEvent(new Event('input', { bubbles: true }));
                        }
                        const toolsBtn = document.querySelector('.mode-btn[data-mode="Tools"]');
                        if (toolsBtn && !toolsBtn.classList.contains('active')) {
                            toolsBtn.click();
                        }
                    }
                });

                exploreContainer.appendChild(exploreDisplay.getElement());
                window.__exploreDisplay = exploreDisplay;
                console.log('ExploreDisplay mounted successfully');
            } else {
                console.error('ExploreDisplay container #exploreDisplay not found');
            }
        } else {
            console.warn('ExploreDisplay not loaded');
        }

        if (typeof BlendGenerator !== 'undefined' && BlendGenerator.init) {
            console.log('Initializing BlendGenerator...');
            BlendGenerator.init({
                color1: this.sessionState.blendColor1 || '#FF6B35',
                color2: this.sessionState.blendColor2 || '#38BDF8',
                steps: parseInt(this.sessionState.blendStepCount, 10) || 5
            });
        } else {
            console.warn('BlendGenerator not loaded');
        }

        if (typeof ShadeDisplay !== 'undefined' && ShadeDisplay.init) {
            console.log('Initializing ShadeDisplay...');
            ShadeDisplay.init({
                hueShift: parseInt(this.sessionState.shadesHueShift, 10) || 15,
                skyLight: parseInt(this.sessionState.shadesSkyLight, 10) || 50,
                skyColor: this.sessionState.shadesSkyColor || '#FFFFFF'
            });
        } else {
            console.warn('ShadeDisplay not loaded');
        }

        if (typeof SavedPalettesList !== 'undefined') {
            const savedWidgetContainer = document.getElementById('saved-palettes-widget');
            if (savedWidgetContainer) {
                console.log('Initializing SavedPalettesList widget...');
                const savedList = new SavedPalettesList({
                    sortBy: this.sessionState.sortBy || 'date',
                    sortAscending: typeof this.sessionState.sortAscending === 'boolean' ? this.sessionState.sortAscending : true,
                    onPaletteSelect: (palette) => {
                        if (palette && palette.colors && palette.colors.length > 0) {
                            const primaryInput = document.getElementById('primaryColorInput');
                            if (primaryInput) {
                                primaryInput.value = palette.colors[0];
                                primaryInput.dispatchEvent(new Event('input', { bubbles: true }));
                            }
                            const toolsBtn = document.querySelector('.mode-btn[data-mode="Tools"]');
                            if (toolsBtn && !toolsBtn.classList.contains('active')) {
                                toolsBtn.click();
                            }
                            if (typeof Toast !== 'undefined') {
                                Toast.success(`Applied "${palette.name}" to Tools`, 1500);
                            }
                        }
                    },
                    editableNames: true,
                    showDate: true,
                    maxSwatches: 5,
                    variant: 'compact'
                });
                savedWidgetContainer.appendChild(savedList.getElement());
                savedList.loadFromStorage();
                window.__savedListWidget = savedList;
                console.log('SavedPalettesList widget mounted successfully');
            }
        }
    },

    setupGlobalEventListeners() {
        const updateSavedCount = () => {
            const countBadge = document.getElementById('saved-palettes-count');
            if (countBadge) {
                let count = 0;
                if (typeof StorageService !== 'undefined') {
                    count = StorageService.getAllPalettes().length;
                } else {
                    const saved = localStorage.getItem('monkeyart:palettes');
                    const palettes = saved ? JSON.parse(saved) : [];
                    count = palettes.length;
                }
                countBadge.textContent = count;
            }
        };

        document.addEventListener('paletteSaved', (e) => {
            console.log('Palette saved event received:', e.detail);
            if (window.__savedListWidget) {
                window.__savedListWidget.refresh();
            }
            if (window.__exploreDisplay) {
                window.__exploreDisplay.refreshSavedPalettes();
            }
            updateSavedCount();
        });

        document.addEventListener('paletteDeleted', () => {
            console.log('Palette deleted event received');
            if (window.__savedListWidget) {
                window.__savedListWidget.refresh();
            }
            if (window.__exploreDisplay) {
                window.__exploreDisplay.refreshSavedPalettes();
            }
            updateSavedCount();
        });

        document.addEventListener('palettesUpdated', () => {
            console.log('Palettes updated event received');
            if (window.__savedListWidget) {
                window.__savedListWidget.refresh();
            }
            if (window.__exploreDisplay) {
                window.__exploreDisplay.refreshSavedPalettes();
            }
            updateSavedCount();
        });

        if (typeof AppState !== 'undefined') {
            let lastMode = null;
            let lastPrimaryColor = null;

            AppState.subscribe((state) => {
                if (typeof state.mode === 'string' && state.mode !== lastMode) {
                    lastMode = state.mode;
                    StateManager.save('mode', state.mode);
                }
                if (typeof state.primaryColor === 'string' && state.primaryColor !== lastPrimaryColor) {
                    lastPrimaryColor = state.primaryColor;
                    StateManager.save('primaryColor', state.primaryColor);
                }
            });
        }

        let saveTimeout = null;
        const debouncedSave = () => {
            if (saveTimeout) {
                cancelAnimationFrame(saveTimeout);
            }
            saveTimeout = requestAnimationFrame(() => {
                saveTimeout = null;
                this.saveSessionState();
            });
        };

        document.addEventListener('stateChanged', debouncedSave);

        window.addEventListener('beforeunload', () => {
            this.saveSessionState();
        });

        window.addEventListener('pagehide', () => {
            this.saveSessionState();
        });

        setTimeout(updateSavedCount, 500);
    },

    setupModeSwitch() {
        const toolsPanel = document.getElementById('toolsPanel');
        const explorePanel = document.getElementById('explorePanel');
        const toolsRightPanel = document.getElementById('toolsRightPanel');
        const exploreRightPanel = document.getElementById('exploreRightPanel');

        if (!toolsPanel || !explorePanel || !toolsRightPanel || !exploreRightPanel) {
            console.warn('Mode switch: Required panels not found');
            return;
        }

        if (typeof AppState !== 'undefined') {
            AppState.subscribe((state) => {
                const isToolsMode = state.mode === 'Tools';
                toolsPanel.classList.toggle('hidden', !isToolsMode);
                explorePanel.classList.toggle('hidden', isToolsMode);
                toolsRightPanel.classList.toggle('hidden', !isToolsMode);
                exploreRightPanel.classList.toggle('hidden', isToolsMode);
            });

            const initialState = AppState.getState();
            const isToolsMode = initialState.mode === 'Tools';
            toolsPanel.classList.toggle('hidden', !isToolsMode);
            explorePanel.classList.toggle('hidden', isToolsMode);
            toolsRightPanel.classList.toggle('hidden', !isToolsMode);
            exploreRightPanel.classList.toggle('hidden', isToolsMode);
        }
    },

    syncPrimaryColorWithBlend() {
        if (typeof AppState === 'undefined') return;

        AppState.subscribe((state) => {
            if (state.primaryColor && typeof BlendGenerator !== 'undefined') {
                if (BlendGenerator.updatePrimaryColor) {
                    BlendGenerator.updatePrimaryColor(state.primaryColor);
                }
            }
        });

        const primaryColorInput = document.getElementById('primaryColorInput');
        if (primaryColorInput) {
            primaryColorInput.addEventListener('change', (e) => {
                const newColor = e.target.value;
                if (
                    newColor &&
                    typeof BlendGenerator !== 'undefined' &&
                    BlendGenerator.updatePrimaryColor
                ) {
                    BlendGenerator.updatePrimaryColor(newColor);
                }
                this.saveSessionState();
            });
        }

        const hueSlider = document.getElementById('primaryHueSlider');
        const satSlider = document.getElementById('primarySatSlider');
        const lightSlider = document.getElementById('primaryLightSlider');

        let sliderTimeout = null;
        const updateFromHSL = () => {
            if (sliderTimeout) {
                cancelAnimationFrame(sliderTimeout);
            }
            sliderTimeout = requestAnimationFrame(() => {
                sliderTimeout = null;
                if (
                    primaryColorInput &&
                    typeof BlendGenerator !== 'undefined' &&
                    BlendGenerator.updatePrimaryColor
                ) {
                    BlendGenerator.updatePrimaryColor(primaryColorInput.value);
                }
                this.saveSessionState();
            });
        };

        if (hueSlider) hueSlider.addEventListener('input', updateFromHSL);
        if (satSlider) satSlider.addEventListener('input', updateFromHSL);
        if (lightSlider) lightSlider.addEventListener('input', updateFromHSL);
    },

    verifyGenerators() {
        const expected = [
            'PaletteGenerator',
            'PaletteDisplay',
            'ExploreDisplay',
            'SavedPalettesList',
            'BlendGenerator',
            'ShadeDisplay',
            'BlendDisplay',
        ];
        expected.forEach((component) => {
            if (typeof window[component] === 'undefined') {
                console.warn(`${component} not loaded`);
            } else {
                console.log(`${component} is available`);
            }
        });
    }
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => app.init());
} else {
    app.init();
}