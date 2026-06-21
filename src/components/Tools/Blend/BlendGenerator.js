const BlendGenerator = (() => {
    const container = document.getElementById('blendDisplay');
    let blendDisplay = null;
    let sessionState = {};

    if (!container) {
        console.error('BlendGenerator: DOM element with id "blendDisplay" not found');
        return {};
    }

    const loadBlendState = () => {
        if (typeof StateManager === 'undefined') {
            return {};
        }

        return {
            blendColor1: StateManager.get('blendColor1', null),
            blendColor2: StateManager.get('blendColor2', '#0066CC'),
            blendStepCount: StateManager.get('blendStepCount', 5),
        };
    };

    const saveBlendState = (data) => {
        if (typeof StateManager === 'undefined' || !data) return;

        if (typeof data.primaryColor === 'string') {
            StateManager.save('blendColor1', data.primaryColor);
        }
        if (typeof data.blendColor === 'string') {
            StateManager.save('blendColor2', data.blendColor);
        }
        if (typeof data.blendCount === 'number') {
            StateManager.save('blendStepCount', data.blendCount);
        }
    };

    const init = (options = {}) => {
        if (options.color1) sessionState.blendColor1 = options.color1;
        if (options.color2) sessionState.blendColor2 = options.color2;
        if (options.steps) sessionState.blendStepCount = options.steps;

        const saved = { ...loadBlendState(), ...sessionState };

        let primaryColor = '#FFD700';
        if (typeof AppState !== 'undefined') {
            const state = AppState.getState();
            primaryColor = state.primaryColor || '#FFD700';
        }

        const blendColor = typeof saved.blendColor2 === 'string' ? saved.blendColor2 : '#0066CC';
        const blendCount = typeof saved.blendStepCount === 'number' ? saved.blendStepCount : 5;

        blendDisplay = new BlendDisplay({
            primaryColor: primaryColor,
            blendColor: blendColor,
            blendCount: blendCount,
            onChange: (data) => {
                window.currentBlendData = data;
                saveBlendState(data);

                document.dispatchEvent(
                    new CustomEvent('blendUpdated', {
                        detail: data,
                    }),
                );
            },
        });

        container.innerHTML = '';
        container.appendChild(blendDisplay.getElement());

        console.log('BlendGenerator initialized with self-contained BlendDisplay');
    };

    const updatePrimaryColor = (newPrimaryColor) => {
        if (blendDisplay && newPrimaryColor) {
            blendDisplay.setPrimaryColor(newPrimaryColor);
        }
    };

    const getBlendDisplay = () => {
        return blendDisplay;
    };

    const setSessionState = (state = {}) => {
        if (typeof state !== 'object' || state === null) return;
        sessionState = {
            ...sessionState,
            ...state,
        };
    };

    const getSessionState = () => {
        if (blendDisplay) {
            return {
                blendColor1: blendDisplay.primaryColor,
                blendColor2: blendDisplay.blendColor,
                blendStepCount: blendDisplay.blendCount,
            };
        }
        return {
            blendColor1: sessionState.blendColor1 || null,
            blendColor2: sessionState.blendColor2 || '#0066CC',
            blendStepCount: sessionState.blendStepCount || 5,
        };
    };

    const refresh = () => {
        if (blendDisplay) {
            blendDisplay.updateBlends();
        }
    };

    const getCurrentColors = () => {
        if (blendDisplay && blendDisplay.getCurrentColors) {
            return blendDisplay.getCurrentColors();
        }
        return [];
    };

    return {
        init,
        updatePrimaryColor,
        getBlendDisplay,
        setSessionState,
        getSessionState,
        refresh,
        getCurrentColors,
    };
})();

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        if (typeof BlendGenerator !== 'undefined' && BlendGenerator.init) {
            BlendGenerator.init();
        }
    });
} else {
    if (typeof BlendGenerator !== 'undefined' && BlendGenerator.init) {
        BlendGenerator.init();
    }
}