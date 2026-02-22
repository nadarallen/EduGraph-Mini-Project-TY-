import { useEffect } from 'react';

/**
 * Hook to warn user when they switch tabs or lose focus during a critical session
 * @param {string} message - Message to display in the alert
 */
export const useTabFocusWarning = (message = "Warning: Switching tabs during the test is strictly prohibited. This incident has been logged!") => {
    useEffect(() => {
        const handleVisibilityChange = () => {
            // If the tab is hidden (user switched tabs, minimized, etc.)
            if (document.hidden) {
                alert(message);
                // In a real app, you might want to auto-submit or log this to the backend here
            }
        };

        const handleBlur = () => {
            // In some browsers/cases, window blur might trigger before visibility change on Alt+Tab
            // But alert on blur can be annoying if the user just clicks outside the viewport (e.g. devtools)
            // So we usually rely on visibilitychange for tab switching better.
            // However, for strict proctoring, blur can be used.
            // Let's stick to visibilitychange as requested "switches the tab"
        };

        // document.addEventListener("visibilitychange", handleVisibilityChange);
        // Using window blur is more aggressive but covers Alt+Tab better in some cases,
        // but visibilitychange is standard for "tab switching".

        document.addEventListener("visibilitychange", handleVisibilityChange);

        return () => {
            document.removeEventListener("visibilitychange", handleVisibilityChange);
        };
    }, [message]);
};
