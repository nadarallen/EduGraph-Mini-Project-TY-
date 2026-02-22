import React from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import './Auth.css';

export const AuthCard = ({ children, className = "" }) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className={`auth-glass w-full max-w-md p-8 rounded-2xl shadow-2xl relative overflow-hidden hover-glow transition-all ${className}`}
    >
        {children}
    </motion.div>
);

export const AnimatedInput = ({ icon: Icon, label, type, name, value, onChange, placeholder = " ", required = true, className = "" }) => (
    <div className={`relative mb-6 group ${className}`}>
        {Icon && (
            <div className="absolute left-4 top-[18px] text-slate-400 group-focus-within:text-blue-500 transition-colors">
                <Icon size={18} />
            </div>
        )}
        <input
            type={type}
            name={name}
            id={name}
            value={value}
            onChange={onChange}
            required={required}
            placeholder={placeholder}
            className={`w-full bg-white/5 dark:bg-slate-900/40 border border-slate-200/20 dark:border-slate-700/50 rounded-xl px-4 py-3.5 
                 ${Icon ? 'pl-11' : ''} text-slate-800 dark:text-white placeholder-transparent focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all input-field-animated`}
        />
        <label
            htmlFor={name}
            className={`absolute left-0 ${Icon ? 'ml-11' : 'ml-4'} top-3.5 text-slate-400 pointer-events-none transition-all duration-200 origin-left`}
        >
            {label}
        </label>
    </div>
);

export const GradientButton = ({ children, loading, type = "submit", onClick, className = "" }) => (
    <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        type={type}
        disabled={loading}
        onClick={onClick}
        className={`w-full py-3.5 rounded-xl font-bold text-white bg-gradient-to-r from-blue-600 to-blue-500 
               hover:from-blue-700 hover:to-blue-600 transition-all shadow-lg shadow-blue-500/20 
               disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 group ${className}`}
    >
        {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
            <>
                {children}
                <motion.div
                    className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"
                    initial={false}
                    transition={{ duration: 0.3 }}
                />
            </>
        )}
    </motion.button>
);

export const AuthTabs = ({ activeTab, tabs, onTabChange }) => (
    <div className="relative flex p-1 bg-slate-100 dark:bg-slate-800/50 rounded-xl mb-8">
        <motion.div
            className="absolute h-[calc(100%-8px)] rounded-lg bg-white dark:bg-slate-700 shadow-sm"
            initial={false}
            animate={{
                width: `${100 / tabs.length}%`,
                x: `${tabs.findIndex(t => t.id === activeTab) * 100}%`
            }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
        />
        {tabs.map((tab) => (
            <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`relative z-10 flex-1 py-2 text-sm font-semibold transition-colors
                   ${activeTab === tab.id ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
                {tab.label}
            </button>
        ))}
    </div>
);
