import React from 'react';

const MainLayout = ({ children, sidebar }) => {
    return (
        <div className="flex h-screen overflow-hidden bg-neutral-950 text-neutral-100 font-sans">
            {sidebar}

            <main className="flex-1 relative overflow-hidden flex flex-col">
                {/* Background pattern */}
                <div className="absolute inset-0 z-0 opacity-40 pointer-events-none"
                    style={{
                        backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(124, 58, 237, 0.05), transparent 60%)',
                    }}
                />

                <div className="relative z-10 w-full h-full flex flex-col p-6 md:p-8 overflow-y-auto">
                    {children}
                </div>
            </main>
        </div>
    );
};

export default MainLayout;
