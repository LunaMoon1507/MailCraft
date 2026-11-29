// AI attribution: GPT-5.6 Luna was used to generate the boilerplate React hook code

import { useEffect, useState } from 'react';
import { authToken, isAdminStorage } from '@/lib/auth';

export function useAuth() {
    const [token, setToken] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [isAdmin, setIsAdmin] = useState(false)

    useEffect(() => {
        let active = true;

        // if the jwt token gets updated in the extension storage (by log out or log in) automatically update the token state
        const unwatch = authToken.watch((newToken) => {
            if (active) {
                setToken(newToken ?? null);
                setLoading(false);
            }
        })

        const unwatchAdmin = isAdminStorage.watch((newValue) => {
            if (active) {
                setIsAdmin(newValue ?? false);
            }
        })

        // get token + admin value initially
        Promise.all([
            authToken.getValue(),
            isAdminStorage.getValue()
        ]).then(([tokenValue, adminValue]) => {
            if (active) {
                setToken(tokenValue ?? null);
                setIsAdmin(adminValue ?? false);
                setLoading(false);
            }
        });

        return () => {
            active = false;
            unwatch();
            unwatchAdmin();
        };
    }, []);

    return {
        token, isAuthenticated: !!token, loading, isAdmin
    };
}