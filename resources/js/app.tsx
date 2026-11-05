import '../css/app.css';

import { createRoot } from 'react-dom/client';
import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { ConfirmToastProvider } from './Components/ui/ConfirmAlertToast';

const appName = import.meta.env.VITE_APP_NAME || 'WARIS';

createInertiaApp({
    title: (title) => `${title} - ${appName}`,
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.tsx`,
            import.meta.glob('./Pages/**/*.tsx')
        ),
    setup({ el, App, props }) {
        const root = createRoot(el);
        root.render(
            <ConfirmToastProvider>
                <App {...props} />
            </ConfirmToastProvider>
        );
    },
    progress: {
        color: '#F59E0B',
    },
});
