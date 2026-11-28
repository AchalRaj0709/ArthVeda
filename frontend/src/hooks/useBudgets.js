import { useEffect, useState } from 'react';
import axios from 'axios';

const useBudgets = () => {
    const [budgets, setBudgets] = useState([]);
    const [status, setStatus] = useState('loading');
    useEffect(() => {
        let active = true;
        axios.get('/api/budgets')
            .then(({ data }) => { if (active) { setBudgets(data); setStatus('ready'); } })
            .catch(() => { if (active) setStatus('error'); });
        return () => { active = false; };
    }, []);
    const saveBudget = async (category, amount) => {
        const { data } = await axios.put(`/api/budgets/${encodeURIComponent(category)}`, { amount });
        setBudgets(previous => [...previous.filter(item => item.category !== category), data].sort((a, b) => a.category.localeCompare(b.category)));
        setStatus('ready');
    };
    const deleteBudget = async category => {
        await axios.delete(`/api/budgets/${encodeURIComponent(category)}`);
        setBudgets(previous => previous.filter(item => item.category !== category));
    };
    return { budgets, status, saveBudget, deleteBudget };
};

export default useBudgets;
