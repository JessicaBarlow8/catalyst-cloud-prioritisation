import React, { useState, useEffect } from 'react';
import { Plus, TrendingUp, Users, Zap, Clock, ArrowUpRight, Filter, Check, X, ChevronDown, DollarSign } from 'lucide-react';

// Product Prioritization Tool with RICE Framework
export default function ProductPrioritizationTool() {
  const [ideas, setIdeas] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('score');
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  
  // Business configuration settings
  const [businessConfig, setBusinessConfig] = useState({
    // Team costs
    avgDeveloperCost: 60000, // Annual salary in £
    overheadMultiplier: 1.5, // Benefits, tools, etc.
    infrastructureCostPerMonth: 5000,
    // Coeus SEP product settings
    coeusPricePerUser: 50, // £ per user per month
    coeusAvgUsersPerCustomer: 10, // Average users per customer
    // Fusion product settings
    fusionAnnualPrice: 16000, // £ per year, unlimited usage
    fusionAvgCustomersServed: 50, // Average customers on Fusion
    // Shared metrics
    avgCustomerAcquisitionCost: 200,
    avgCustomerLifetimeMonths: 24, // How long customers stay
    avgChurnRate: 0.15 // 15% annual churn
  });
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    submittedBy: '',
    reach: '',
    impact: '',
    confidence: '',
    effort: '',
    category: 'feature',
    status: 'submitted',
    product: 'both', // 'coeus', 'fusion', or 'both'
    // Financial ROI fields
    revenueIncrease: '',
    costSavings: '',
    implementationCost: '',
    timeToROI: ''
  });

  // Load ideas from storage on mount
  useEffect(() => {
    loadIdeas();
    loadBusinessConfig();
  }, []);

  const loadBusinessConfig = async () => {
    try {
      const result = await window.storage.get('business-config');
      if (result) {
        setBusinessConfig(JSON.parse(result.value));
      }
    } catch (error) {
      console.log('Using default business configuration');
    }
  };

  const saveBusinessConfig = async (config) => {
    try {
      await window.storage.set('business-config', JSON.stringify(config));
      setBusinessConfig(config);
      alert('Business configuration saved successfully!');
    } catch (error) {
      console.error('Error saving configuration:', error);
      alert('Failed to save configuration');
    }
  };

  const loadIdeas = async () => {
    try {
      const result = await window.storage.list('idea:');
      if (result && result.keys) {
        const loadedIdeas = await Promise.all(
          result.keys.map(async (key) => {
            const item = await window.storage.get(key);
            return item ? JSON.parse(item.value) : null;
          })
        );
        setIdeas(loadedIdeas.filter(Boolean).sort((a, b) => b.riceScore - a.riceScore));
      }
    } catch (error) {
      console.log('No existing ideas found, starting fresh');
      setIdeas([]);
    }
    setLoading(false);
  };

  const calculateRICE = (reach, impact, confidence, effort) => {
    const r = parseFloat(reach) || 0;
    const i = parseFloat(impact) || 0;
    const c = parseFloat(confidence) || 0;
    const e = parseFloat(effort) || 1;
    return ((r * i * c) / e).toFixed(2);
  };

  const calculateROI = (reach, impact, effort) => {
    const value = (parseFloat(reach) || 0) * (parseFloat(impact) || 0);
    const cost = parseFloat(effort) || 1;
    return ((value / cost) * 100).toFixed(0);
  };

  // Auto-calculate implementation cost based on effort and team costs
  const autoCalculateImplementationCost = (effort) => {
    const personMonths = parseFloat(effort) || 0;
    const monthlyCostPerDeveloper = (businessConfig.avgDeveloperCost / 12) * businessConfig.overheadMultiplier;
    const infrastructureCost = businessConfig.infrastructureCostPerMonth * personMonths;
    return Math.round(monthlyCostPerDeveloper * personMonths + infrastructureCost);
  };

  // Auto-calculate revenue increase based on reach, impact, and product
  const autoCalculateRevenueIncrease = (reach, impact, product) => {
    const userReach = parseFloat(reach) || 0;
    const impactMultiplier = parseFloat(impact) || 1;
    
    let totalRevenue = 0;
    
    // Coeus SEP calculation: per-user subscription model
    if (product === 'coeus' || product === 'both') {
      // Different conversion rates based on impact
      let conversionRate = 0;
      if (impactMultiplier >= 2) {
        conversionRate = 0.25; // 25% of reached users convert to paying
      } else if (impactMultiplier >= 1) {
        conversionRate = 0.15; // 15% conversion
      } else {
        conversionRate = 0.08; // 8% conversion
      }
      
      const newCoeusUsers = userReach * conversionRate;
      const coeusMonthlyRevenue = newCoeusUsers * businessConfig.coeusPricePerUser;
      const coeusAnnualRevenue = coeusMonthlyRevenue * 12;
      
      totalRevenue += coeusAnnualRevenue;
    }
    
    // Fusion calculation: fixed annual price, unlimited usage
    if (product === 'fusion' || product === 'both') {
      // Impact drives new customer acquisition or retention
      let customerEffect = 0;
      if (impactMultiplier >= 2) {
        // High impact: attract new customers
        customerEffect = Math.floor(userReach / 1000) * 2; // 2 new customers per 1000 users reached
      } else if (impactMultiplier >= 1) {
        // Medium impact: improve retention (reduces churn)
        const churnReduction = businessConfig.avgChurnRate * 0.3; // 30% churn reduction
        const customersRetained = businessConfig.fusionAvgCustomersServed * churnReduction;
        customerEffect = customersRetained;
      } else {
        // Low impact: marginal retention improvement
        const churnReduction = businessConfig.avgChurnRate * 0.1;
        const customersRetained = businessConfig.fusionAvgCustomersServed * churnReduction;
        customerEffect = customersRetained;
      }
      
      const fusionRevenue = customerEffect * businessConfig.fusionAnnualPrice;
      totalRevenue += fusionRevenue;
    }
    
    return Math.round(totalRevenue);
  };

  // Auto-calculate cost savings based on efficiency improvements
  const autoCalculateCostSavings = (reach, impact, category) => {
    const impactScore = parseFloat(impact) || 0;
    const userReach = parseFloat(reach) || 0;
    
    // Different categories have different cost saving potentials
    const savingsMultipliers = {
      'technical': 0.3, // Technical debt savings in efficiency
      'improvement': 0.2, // Process improvements
      'feature': 0.1, // Features may reduce support costs
      'bugfix': 0.15 // Bug fixes reduce support burden
    };

    const multiplier = savingsMultipliers[category] || 0.1;
    
    // Calculate based on reduced customer acquisition cost and support costs
    const reducedCAC = userReach * businessConfig.avgCustomerAcquisitionCost * multiplier * impactScore;
    const reducedSupport = userReach * 10 * impactScore; // $10 per user in reduced support
    
    return Math.round(reducedCAC + reducedSupport);
  };

  // Auto-calculate time to ROI based on category and effort
  const autoCalculateTimeToROI = (effort, category) => {
    const baseTime = parseFloat(effort) || 0;
    
    // Different categories have different time to value
    const timeMultipliers = {
      'feature': 2, // Features take time to gain traction
      'improvement': 1.5, // Improvements show value faster
      'bugfix': 0.5, // Bug fixes show immediate value
      'technical': 2.5 // Technical debt payoff takes longer
    };

    const multiplier = timeMultipliers[category] || 1.5;
    return Math.round(baseTime * multiplier * 10) / 10; // Round to 1 decimal
  };

  const calculateFinancialROI = (revenueIncrease, costSavings, implementationCost) => {
    const revenue = parseFloat(revenueIncrease) || 0;
    const savings = parseFloat(costSavings) || 0;
    const cost = parseFloat(implementationCost) || 1;
    const totalGain = revenue + savings;
    const netGain = totalGain - cost;
    const roiPercentage = ((netGain / cost) * 100).toFixed(1);
    return {
      totalGain,
      netGain,
      roiPercentage,
      breakEvenMonths: cost > 0 ? ((cost / totalGain) * 12).toFixed(1) : 0
    };
  };

  const calculatePaybackPeriod = (implementationCost, revenueIncrease, costSavings) => {
    const totalMonthlyBenefit = (parseFloat(revenueIncrease) || 0) / 12 + (parseFloat(costSavings) || 0) / 12;
    const cost = parseFloat(implementationCost) || 0;
    if (totalMonthlyBenefit <= 0) return 'N/A';
    return (cost / totalMonthlyBenefit).toFixed(1);
  };

  const calculateFirstYearValue = (revenueIncrease, costSavings, implementationCost, timeToROI) => {
    const months = 12 - (parseFloat(timeToROI) || 0);
    if (months <= 0) return 0;
    const monthlyRevenue = (parseFloat(revenueIncrease) || 0) / 12;
    const monthlySavings = (parseFloat(costSavings) || 0) / 12;
    const totalBenefit = (monthlyRevenue + monthlySavings) * months;
    return totalBenefit - (parseFloat(implementationCost) || 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const riceScore = calculateRICE(
      formData.reach,
      formData.impact,
      formData.confidence,
      formData.effort
    );
    
    const roi = calculateROI(
      formData.reach,
      formData.impact,
      formData.effort
    );

    const financialROI = calculateFinancialROI(
      formData.revenueIncrease,
      formData.costSavings,
      formData.implementationCost
    );

    const paybackPeriod = calculatePaybackPeriod(
      formData.implementationCost,
      formData.revenueIncrease,
      formData.costSavings
    );

    const firstYearValue = calculateFirstYearValue(
      formData.revenueIncrease,
      formData.costSavings,
      formData.implementationCost,
      formData.timeToROI
    );

    const newIdea = {
      ...formData,
      id: Date.now().toString(),
      riceScore: parseFloat(riceScore),
      roi: parseInt(roi),
      submittedDate: new Date().toISOString(),
      reach: parseFloat(formData.reach),
      impact: parseFloat(formData.impact),
      confidence: parseFloat(formData.confidence),
      effort: parseFloat(formData.effort),
      revenueIncrease: parseFloat(formData.revenueIncrease) || 0,
      costSavings: parseFloat(formData.costSavings) || 0,
      implementationCost: parseFloat(formData.implementationCost) || 0,
      timeToROI: parseFloat(formData.timeToROI) || 0,
      financialROI: financialROI,
      paybackPeriod: paybackPeriod,
      firstYearValue: firstYearValue
    };

    try {
      await window.storage.set(`idea:${newIdea.id}`, JSON.stringify(newIdea));
      setIdeas(prev => [newIdea, ...prev].sort((a, b) => b.riceScore - a.riceScore));
      setFormData({
        title: '',
        description: '',
        submittedBy: '',
        reach: '',
        impact: '',
        confidence: '',
        effort: '',
        category: 'feature',
        status: 'submitted',
        product: 'both',
        revenueIncrease: '',
        costSavings: '',
        implementationCost: '',
        timeToROI: ''
      });
      setShowForm(false);
    } catch (error) {
      console.error('Error saving idea:', error);
      alert('Failed to save idea. Please try again.');
    }
  };

  const updateStatus = async (id, newStatus) => {
    const updatedIdeas = ideas.map(idea => 
      idea.id === id ? { ...idea, status: newStatus } : idea
    );
    
    const ideaToUpdate = updatedIdeas.find(i => i.id === id);
    if (ideaToUpdate) {
      try {
        await window.storage.set(`idea:${id}`, JSON.stringify(ideaToUpdate));
        setIdeas(updatedIdeas);
      } catch (error) {
        console.error('Error updating status:', error);
      }
    }
  };

  const deleteIdea = async (id) => {
    if (window.confirm('Are you sure you want to delete this idea?')) {
      try {
        await window.storage.delete(`idea:${id}`);
        setIdeas(prev => prev.filter(idea => idea.id !== id));
      } catch (error) {
        console.error('Error deleting idea:', error);
      }
    }
  };

  const getFilteredAndSortedIdeas = () => {
    let filtered = ideas;
    
    if (filter !== 'all') {
      filtered = ideas.filter(idea => idea.status === filter);
    }
    
    return [...filtered].sort((a, b) => {
      switch(sortBy) {
        case 'score': return b.riceScore - a.riceScore;
        case 'roi': return b.roi - a.roi;
        case 'effort': return a.effort - b.effort;
        case 'date': return new Date(b.submittedDate) - new Date(a.submittedDate);
        default: return 0;
      }
    });
  };

  const filteredIdeas = getFilteredAndSortedIdeas();

  const getScoreColor = (score) => {
    if (score >= 100) return '#10b981';
    if (score >= 50) return '#f59e0b';
    return '#ef4444';
  };

  const getPriorityLabel = (score) => {
    if (score >= 100) return 'High Priority';
    if (score >= 50) return 'Medium Priority';
    return 'Low Priority';
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        fontFamily: '"IBM Plex Sans", system-ui, -apple-system, sans-serif'
      }}>
        <div style={{ color: 'white', fontSize: '1.25rem' }}>Loading...</div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
      fontFamily: '"IBM Plex Sans", system-ui, -apple-system, sans-serif',
      padding: '2rem 1rem'
    }}>
      {/* Header */}
      <header style={{
        maxWidth: '1400px',
        margin: '0 auto 3rem',
        animation: 'slideDown 0.6s cubic-bezier(0.16, 1, 0.3, 1)'
      }}>
        <div style={{
          background: 'rgba(255, 255, 255, 0.98)',
          borderRadius: '24px',
          padding: '2.5rem 3rem',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
          backdropFilter: 'blur(10px)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
            <div style={{
              background: 'linear-gradient(135deg, #0a4d8f 0%, #0891b2 100%)',
              padding: '0.75rem 1.5rem',
              borderRadius: '12px',
              fontWeight: '800',
              fontSize: '1.5rem',
              color: 'white',
              letterSpacing: '0.05em'
            }}>
              CATALYST
            </div>
            <div style={{ color: '#64748b', fontSize: '1.25rem', fontWeight: '600' }}>
              Cloud
            </div>
          </div>
          <h1 style={{
            margin: '0 0 0.75rem',
            fontSize: '2.75rem',
            fontWeight: '800',
            background: 'linear-gradient(135deg, #0a4d8f 0%, #0891b2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '-0.02em'
          }}>
            Product Prioritisation Hub
          </h1>
          <p style={{
            margin: '0 0 2rem',
            color: '#64748b',
            fontSize: '1.125rem',
            letterSpacing: '-0.01em'
          }}>
            Standardised evaluation framework for Coeus SEP and Fusion feature requests
          </p>
          
          {/* Stats Row */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1.5rem',
            marginBottom: '2rem'
          }}>
            <StatCard
              icon={<TrendingUp size={24} />}
              label="Total Ideas"
              value={ideas.length}
              color="#0a4d8f"
            />
            <StatCard
              icon={<Check size={24} />}
              label="Approved"
              value={ideas.filter(i => i.status === 'approved').length}
              color="#10b981"
            />
            <StatCard
              icon={<Clock size={24} />}
              label="Under Review"
              value={ideas.filter(i => i.status === 'submitted').length}
              color="#f59e0b"
            />
            <StatCard
              icon={<X size={24} />}
              label="Declined"
              value={ideas.filter(i => i.status === 'declined').length}
              color="#ef4444"
            />
          </div>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <button
              onClick={() => setShowForm(!showForm)}
              style={{
                background: 'linear-gradient(135deg, #0a4d8f 0%, #0891b2 100%)',
                color: 'white',
                border: 'none',
                padding: '1rem 2rem',
                borderRadius: '12px',
                fontSize: '1rem',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                boxShadow: '0 4px 12px rgba(10, 77, 143, 0.4)',
                transition: 'all 0.3s ease',
                transform: showForm ? 'scale(0.95)' : 'scale(1)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.05)';
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(10, 77, 143, 0.5)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = showForm ? 'scale(0.95)' : 'scale(1)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(10, 77, 143, 0.4)';
              }}
            >
              <Plus size={20} />
              {showForm ? 'Cancel' : 'Submit New Idea'}
            </button>

            <button
              onClick={() => setShowSettings(!showSettings)}
              style={{
                background: 'white',
                color: '#0a4d8f',
                border: '2px solid #0a4d8f',
                padding: '1rem 2rem',
                borderRadius: '12px',
                fontSize: '1rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#0a4d8f';
                e.currentTarget.style.color = 'white';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'white';
                e.currentTarget.style.color = '#0a4d8f';
              }}
            >
              ⚙️ Business Settings
            </button>
          </div>
        </div>
      </header>

      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        {/* Business Settings Panel */}
        {showSettings && (
          <BusinessSettingsPanel
            config={businessConfig}
            onSave={saveBusinessConfig}
            onClose={() => setShowSettings(false)}
          />
        )}

        {/* Submission Form */}
        {showForm && (
          <div style={{
            background: 'white',
            borderRadius: '24px',
            padding: '3rem',
            marginBottom: '2rem',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
            animation: 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)'
          }}>
            <h2 style={{
              margin: '0 0 0.5rem',
              fontSize: '1.875rem',
              fontWeight: '700',
              color: '#1e293b'
            }}>
              New Idea Submission
            </h2>
            <p style={{
              margin: '0 0 2rem',
              color: '#64748b',
              fontSize: '1rem'
            }}>
              Fill in the details to calculate priority score automatically
            </p>

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gap: '1.5rem' }}>
                <FormField
                  label="Idea Title"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  placeholder="Brief, descriptive title for your idea"
                />

                <FormField
                  label="Description"
                  required
                  type="textarea"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Detailed description of the idea and its potential impact"
                />

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                  <FormField
                    label="Submitted By"
                    required
                    value={formData.submittedBy}
                    onChange={(e) => setFormData({...formData, submittedBy: e.target.value})}
                    placeholder="Your name"
                  />

                  <div>
                    <label style={{
                      display: 'block',
                      marginBottom: '0.5rem',
                      fontWeight: '600',
                      color: '#1e293b',
                      fontSize: '0.875rem'
                    }}>
                      Category <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <select
                      required
                      value={formData.category}
                      onChange={(e) => setFormData({...formData, category: e.target.value})}
                      style={{
                        width: '100%',
                        padding: '0.875rem',
                        border: '2px solid #e2e8f0',
                        borderRadius: '12px',
                        fontSize: '1rem',
                        fontFamily: 'inherit',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <option value="feature">Feature</option>
                      <option value="improvement">Improvement</option>
                      <option value="bugfix">Bug Fix</option>
                      <option value="technical">Technical Debt</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{
                    display: 'block',
                    marginBottom: '0.5rem',
                    fontWeight: '600',
                    color: '#1e293b',
                    fontSize: '0.875rem'
                  }}>
                    Product <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    required
                    value={formData.product}
                    onChange={(e) => setFormData({...formData, product: e.target.value})}
                    style={{
                      width: '100%',
                      padding: '0.875rem',
                      border: '2px solid #e2e8f0',
                      borderRadius: '12px',
                      fontSize: '1rem',
                      fontFamily: 'inherit',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <option value="both">Both Products (Coeus SEP & Fusion)</option>
                    <option value="coeus">Coeus SEP Only (£50/user/month)</option>
                    <option value="fusion">Fusion Only (£16k/year unlimited)</option>
                  </select>
                  <div style={{
                    marginTop: '0.5rem',
                    fontSize: '0.8rem',
                    color: '#64748b'
                  }}>
                    Select which product(s) this feature applies to for accurate ROI calculation
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>

                {/* RICE Scoring Section */}
                <div style={{
                  background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
                  padding: '2rem',
                  borderRadius: '16px',
                  marginTop: '1rem'
                }}>
                  <h3 style={{
                    margin: '0 0 1.5rem',
                    fontSize: '1.25rem',
                    fontWeight: '700',
                    color: '#1e293b',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <Zap size={20} color="#0a4d8f" />
                    RICE Evaluation Metrics
                  </h3>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                    <FormField
                      label="Reach"
                      type="number"
                      required
                      value={formData.reach}
                      onChange={(e) => setFormData({...formData, reach: e.target.value})}
                      placeholder="# of users/customers per quarter"
                      helper="How many users will this impact per quarter?"
                    />

                    <FormField
                      label="Impact"
                      type="number"
                      required
                      value={formData.impact}
                      onChange={(e) => setFormData({...formData, impact: e.target.value})}
                      placeholder="Score 0.25 - 3"
                      helper="0.25 = Minimal, 0.5 = Low, 1 = Medium, 2 = High, 3 = Massive"
                      min="0.25"
                      max="3"
                      step="0.25"
                    />

                    <FormField
                      label="Confidence"
                      type="number"
                      required
                      value={formData.confidence}
                      onChange={(e) => setFormData({...formData, confidence: e.target.value})}
                      placeholder="Percentage (0-100)"
                      helper="How confident are you in your estimates?"
                      min="0"
                      max="100"
                    />

                    <FormField
                      label="Effort"
                      type="number"
                      required
                      value={formData.effort}
                      onChange={(e) => setFormData({...formData, effort: e.target.value})}
                      placeholder="Person-months"
                      helper="Total person-months of work required"
                      min="0.1"
                      step="0.5"
                    />
                  </div>

                  {/* Live Score Preview */}
                  {formData.reach && formData.impact && formData.confidence && formData.effort && (
                    <div style={{
                      marginTop: '1.5rem',
                      padding: '1.5rem',
                      background: 'white',
                      borderRadius: '12px',
                      border: '2px solid #667eea'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.25rem' }}>
                            Calculated RICE Score
                          </div>
                          <div style={{
                            fontSize: '2.5rem',
                            fontWeight: '800',
                            color: getScoreColor(parseFloat(calculateRICE(
                              formData.reach,
                              formData.impact,
                              formData.confidence,
                              formData.effort
                            )))
                          }}>
                            {calculateRICE(formData.reach, formData.impact, formData.confidence, formData.effort)}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.25rem' }}>
                            Estimated ROI
                          </div>
                          <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0a4d8f' }}>
                            {calculateROI(formData.reach, formData.impact, formData.effort)}%
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Financial ROI Section */}
                <div style={{
                  background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
                  padding: '2rem',
                  borderRadius: '16px',
                  marginTop: '1rem'
                }}>
                  <h3 style={{
                    margin: '0 0 0.5rem',
                    fontSize: '1.25rem',
                    fontWeight: '700',
                    color: '#1e293b',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <ArrowUpRight size={20} color="#10b981" />
                    Financial ROI & Business Impact
                  </h3>
                  <p style={{
                    margin: '0 0 1rem',
                    color: '#64748b',
                    fontSize: '0.875rem'
                  }}>
                    Estimate the financial impact and business value (all values in annual terms)
                  </p>

                  {formData.reach && formData.impact && formData.effort && formData.category && (
                    <div style={{
                      marginBottom: '1.5rem',
                      padding: '1rem',
                      background: 'white',
                      borderRadius: '12px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <div>
                        <div style={{ fontWeight: '600', color: '#1e293b', marginBottom: '0.25rem' }}>
                          💡 Smart Calculation Available
                        </div>
                        <div style={{ fontSize: '0.875rem', color: '#64748b' }}>
                          Auto-calculate ROI fields based on your business metrics
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setFormData({
                            ...formData,
                            revenueIncrease: autoCalculateRevenueIncrease(formData.reach, formData.impact, formData.product),
                            costSavings: autoCalculateCostSavings(formData.reach, formData.impact, formData.category),
                            implementationCost: autoCalculateImplementationCost(formData.effort),
                            timeToROI: autoCalculateTimeToROI(formData.effort, formData.category)
                          });
                        }}
                        style={{
                          background: '#10b981',
                          color: 'white',
                          border: 'none',
                          padding: '0.75rem 1.5rem',
                          borderRadius: '8px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          fontSize: '0.875rem',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        🚀 Auto-Calculate All
                      </button>
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                    <div>
                      <FormField
                        label="Annual Revenue Increase"
                        type="number"
                        value={formData.revenueIncrease}
                        onChange={(e) => setFormData({...formData, revenueIncrease: e.target.value})}
                        placeholder="£"
                        helper="Expected annual revenue increase from this feature"
                        min="0"
                        step="1000"
                      />
                      {formData.reach && formData.impact && formData.product && (
                        <button
                          type="button"
                          onClick={() => setFormData({
                            ...formData,
                            revenueIncrease: autoCalculateRevenueIncrease(formData.reach, formData.impact, formData.product)
                          })}
                          style={{
                            marginTop: '0.5rem',
                            background: 'none',
                            border: 'none',
                            color: '#10b981',
                            fontWeight: '600',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                            textDecoration: 'underline'
                          }}
                        >
                          ✨ Auto-calculate
                        </button>
                      )}
                    </div>

                    <div>
                      <FormField
                        label="Annual Cost Savings"
                        type="number"
                        value={formData.costSavings}
                        onChange={(e) => setFormData({...formData, costSavings: e.target.value})}
                        placeholder="£"
                        helper="Expected annual operational cost savings"
                        min="0"
                        step="1000"
                      />
                      {formData.reach && formData.impact && formData.category && (
                        <button
                          type="button"
                          onClick={() => setFormData({
                            ...formData,
                            costSavings: autoCalculateCostSavings(formData.reach, formData.impact, formData.category)
                          })}
                          style={{
                            marginTop: '0.5rem',
                            background: 'none',
                            border: 'none',
                            color: '#10b981',
                            fontWeight: '600',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                            textDecoration: 'underline'
                          }}
                        >
                          ✨ Auto-calculate
                        </button>
                      )}
                    </div>

                    <div>
                      <FormField
                        label="Implementation Cost"
                        type="number"
                      value={formData.implementationCost}
                      onChange={(e) => setFormData({...formData, implementationCost: e.target.value})}
                      placeholder="£"
                      helper="Total cost to build and launch (salaries, tools, infrastructure)"
                      min="0"
                      step="1000"
                    />
                      {formData.effort && (
                        <button
                          type="button"
                          onClick={() => setFormData({
                            ...formData,
                            implementationCost: autoCalculateImplementationCost(formData.effort)
                          })}
                          style={{
                            marginTop: '0.5rem',
                            background: 'none',
                            border: 'none',
                            color: '#10b981',
                            fontWeight: '600',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                            textDecoration: 'underline'
                          }}
                        >
                          ✨ Auto-calculate
                        </button>
                      )}
                    </div>

                    <div>
                      <FormField
                        label="Time to ROI"
                        type="number"
                        value={formData.timeToROI}
                        onChange={(e) => setFormData({...formData, timeToROI: e.target.value})}
                        placeholder="Months"
                        helper="How many months until business value is realized?"
                        min="0"
                        step="0.5"
                      />
                      {formData.effort && formData.category && (
                        <button
                          type="button"
                          onClick={() => setFormData({
                            ...formData,
                            timeToROI: autoCalculateTimeToROI(formData.effort, formData.category)
                          })}
                          style={{
                            marginTop: '0.5rem',
                            background: 'none',
                            border: 'none',
                            color: '#10b981',
                            fontWeight: '600',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                            textDecoration: 'underline'
                          }}
                        >
                          ✨ Auto-calculate
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Financial ROI Preview */}
                  {formData.revenueIncrease && formData.implementationCost && (
                    <div style={{
                      marginTop: '1.5rem',
                      padding: '2rem',
                      background: 'white',
                      borderRadius: '12px',
                      border: '2px solid #10b981'
                    }}>
                      <h4 style={{
                        margin: '0 0 1.5rem',
                        fontSize: '1rem',
                        fontWeight: '700',
                        color: '#1e293b'
                      }}>
                        📊 Financial Projection
                      </h4>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1.5rem' }}>
                        <FinancialMetric
                          label="Financial ROI"
                          value={`${calculateFinancialROI(formData.revenueIncrease, formData.costSavings, formData.implementationCost).roiPercentage}%`}
                          subtext={calculateFinancialROI(formData.revenueIncrease, formData.costSavings, formData.implementationCost).roiPercentage > 0 ? 'Positive return' : 'Negative return'}
                          color={calculateFinancialROI(formData.revenueIncrease, formData.costSavings, formData.implementationCost).roiPercentage > 0 ? '#10b981' : '#ef4444'}
                        />
                        <FinancialMetric
                          label="Net Gain"
                          value={`£${Math.abs(calculateFinancialROI(formData.revenueIncrease, formData.costSavings, formData.implementationCost).netGain).toLocaleString()}`}
                          subtext={calculateFinancialROI(formData.revenueIncrease, formData.costSavings, formData.implementationCost).netGain > 0 ? 'Profit' : 'Loss'}
                          color={calculateFinancialROI(formData.revenueIncrease, formData.costSavings, formData.implementationCost).netGain > 0 ? '#10b981' : '#ef4444'}
                        />
                        <FinancialMetric
                          label="Payback Period"
                          value={`${calculatePaybackPeriod(formData.implementationCost, formData.revenueIncrease, formData.costSavings)} mo`}
                          subtext="Time to break even"
                          color="#0a4d8f"
                        />
                        <FinancialMetric
                          label="First Year Value"
                          value={`£${Math.abs(calculateFirstYearValue(formData.revenueIncrease, formData.costSavings, formData.implementationCost, formData.timeToROI)).toLocaleString()}`}
                          subtext={calculateFirstYearValue(formData.revenueIncrease, formData.costSavings, formData.implementationCost, formData.timeToROI) > 0 ? 'Year 1 profit' : 'Year 1 investment'}
                          color={calculateFirstYearValue(formData.revenueIncrease, formData.costSavings, formData.implementationCost, formData.timeToROI) > 0 ? '#10b981' : '#f59e0b'}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  style={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    border: 'none',
                    padding: '1.125rem 2rem',
                    borderRadius: '12px',
                    fontSize: '1.125rem',
                    fontWeight: '600',
                    cursor: 'pointer',
                    marginTop: '1rem',
                    boxShadow: '0 4px 12px rgba(102, 126, 234, 0.4)',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'scale(1.02)';
                    e.currentTarget.style.boxShadow = '0 8px 24px rgba(102, 126, 234, 0.5)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
                  }}
                >
                  Submit Idea for Review
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Filters and Sort */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '1.5rem',
          marginBottom: '1.5rem',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
          display: 'flex',
          gap: '1rem',
          flexWrap: 'wrap',
          alignItems: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={20} color="#0a4d8f" />
            <span style={{ fontWeight: '600', color: '#1e293b' }}>Filter:</span>
          </div>
          {['all', 'submitted', 'approved', 'declined', 'in-progress'].map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                border: 'none',
                background: filter === status ? 'linear-gradient(135deg, #0a4d8f 0%, #0891b2 100%)' : '#f1f5f9',
                color: filter === status ? 'white' : '#64748b',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                textTransform: 'capitalize'
              }}
            >
              {status.replace('-', ' ')}
            </button>
          ))}

          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontWeight: '600', color: '#1e293b' }}>Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                border: '2px solid #e2e8f0',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              <option value="score">RICE Score</option>
              <option value="roi">ROI</option>
              <option value="effort">Effort (Low to High)</option>
              <option value="date">Date Submitted</option>
            </select>
          </div>
        </div>

        {/* Ideas List */}
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          {filteredIdeas.length === 0 ? (
            <div style={{
              background: 'white',
              borderRadius: '16px',
              padding: '4rem 2rem',
              textAlign: 'center',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
            }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>💡</div>
              <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.5rem', color: '#1e293b' }}>
                No ideas yet
              </h3>
              <p style={{ margin: 0, color: '#64748b' }}>
                Start by submitting your first idea using the form above
              </p>
            </div>
          ) : (
            filteredIdeas.map((idea, index) => (
              <IdeaCard
                key={idea.id}
                idea={idea}
                index={index}
                onStatusChange={updateStatus}
                onDelete={deleteIdea}
                getScoreColor={getScoreColor}
                getPriorityLabel={getPriorityLabel}
              />
            ))
          )}
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;600;700;800&display=swap');
        
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        input:focus, textarea:focus, select:focus {
          outline: none;
          border-color: #0a4d8f !important;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1) !important;
        }
      `}</style>
    </div>
  );
}

function FinancialMetric({ label, value, subtext, color }) {
  return (
    <div style={{
      background: `${color}08`,
      padding: '1.25rem',
      borderRadius: '12px',
      border: `2px solid ${color}30`
    }}>
      <div style={{
        fontSize: '0.75rem',
        color: '#64748b',
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        marginBottom: '0.5rem'
      }}>
        {label}
      </div>
      <div style={{
        fontSize: '1.75rem',
        fontWeight: '800',
        color: color,
        marginBottom: '0.25rem'
      }}>
        {value}
      </div>
      <div style={{
        fontSize: '0.75rem',
        color: '#64748b'
      }}>
        {subtext}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }) {
  return (
    <div style={{
      background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
      padding: '1.25rem',
      borderRadius: '12px',
      display: 'flex',
      alignItems: 'center',
      gap: '1rem'
    }}>
      <div style={{
        width: '48px',
        height: '48px',
        borderRadius: '12px',
        background: `${color}15`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: color
      }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.25rem' }}>
          {label}
        </div>
        <div style={{ fontSize: '1.875rem', fontWeight: '800', color: '#1e293b' }}>
          {value}
        </div>
      </div>
    </div>
  );
}

function FormField({ label, type = 'text', required, value, onChange, placeholder, helper, min, max, step }) {
  return (
    <div>
      <label style={{
        display: 'block',
        marginBottom: '0.5rem',
        fontWeight: '600',
        color: '#1e293b',
        fontSize: '0.875rem'
      }}>
        {label} {required && <span style={{ color: '#ef4444' }}>*</span>}
      </label>
      {type === 'textarea' ? (
        <textarea
          required={required}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          rows={4}
          style={{
            width: '100%',
            padding: '0.875rem',
            border: '2px solid #e2e8f0',
            borderRadius: '12px',
            fontSize: '1rem',
            fontFamily: 'inherit',
            resize: 'vertical',
            transition: 'all 0.2s ease'
          }}
        />
      ) : (
        <input
          type={type}
          required={required}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          min={min}
          max={max}
          step={step}
          style={{
            width: '100%',
            padding: '0.875rem',
            border: '2px solid #e2e8f0',
            borderRadius: '12px',
            fontSize: '1rem',
            fontFamily: 'inherit',
            transition: 'all 0.2s ease'
          }}
        />
      )}
      {helper && (
        <div style={{
          marginTop: '0.5rem',
          fontSize: '0.8rem',
          color: '#64748b'
        }}>
          {helper}
        </div>
      )}
    </div>
  );
}

function IdeaCard({ idea, index, onStatusChange, onDelete, getScoreColor, getPriorityLabel }) {
  const [expanded, setExpanded] = useState(false);
  
  const statusColors = {
    submitted: { bg: '#fef3c7', text: '#92400e', label: 'Under Review' },
    approved: { bg: '#d1fae5', text: '#065f46', label: 'Approved' },
    declined: { bg: '#fee2e2', text: '#991b1b', label: 'Declined' },
    'in-progress': { bg: '#dbeafe', text: '#1e40af', label: 'In Progress' }
  };

  const status = statusColors[idea.status] || statusColors.submitted;

  return (
    <div style={{
      background: 'white',
      borderRadius: '20px',
      padding: '2rem',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
      transition: 'all 0.3s ease',
      animation: `slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) ${index * 0.05}s backwards`
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
            <span style={{
              padding: '0.375rem 0.875rem',
              borderRadius: '8px',
              background: status.bg,
              color: status.text,
              fontSize: '0.8rem',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              {status.label}
            </span>
            <span style={{
              padding: '0.375rem 0.875rem',
              borderRadius: '8px',
              background: '#f1f5f9',
              color: '#475569',
              fontSize: '0.8rem',
              fontWeight: '600',
              textTransform: 'capitalize'
            }}>
              {idea.category}
            </span>
            <span style={{
              padding: '0.375rem 0.875rem',
              borderRadius: '8px',
              background: idea.product === 'coeus' ? '#dbeafe' : idea.product === 'fusion' ? '#e0e7ff' : '#f3e8ff',
              color: idea.product === 'coeus' ? '#1e40af' : idea.product === 'fusion' ? '#4338ca' : '#6b21a8',
              fontSize: '0.8rem',
              fontWeight: '600'
            }}>
              {idea.product === 'coeus' ? '📦 Coeus SEP' : idea.product === 'fusion' ? '🔄 Fusion' : '🎯 Both Products'}
            </span>
          </div>
          <h3 style={{
            margin: '0 0 0.5rem',
            fontSize: '1.5rem',
            fontWeight: '700',
            color: '#1e293b'
          }}>
            {idea.title}
          </h3>
          <p style={{
            margin: '0 0 0.75rem',
            color: '#64748b',
            fontSize: '0.95rem',
            lineHeight: '1.6'
          }}>
            {expanded ? idea.description : `${idea.description.substring(0, 150)}${idea.description.length > 150 ? '...' : ''}`}
          </p>
          {idea.description.length > 150 && (
            <button
              onClick={() => setExpanded(!expanded)}
              style={{
                background: 'none',
                border: 'none',
                color: '#0a4d8f',
                fontWeight: '600',
                cursor: 'pointer',
                padding: '0',
                fontSize: '0.9rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem'
              }}
            >
              {expanded ? 'Show less' : 'Read more'}
              <ChevronDown
                size={16}
                style={{
                  transform: expanded ? 'rotate(180deg)' : 'rotate(0)',
                  transition: 'transform 0.3s ease'
                }}
              />
            </button>
          )}
        </div>

        <div style={{
          background: `linear-gradient(135deg, ${getScoreColor(idea.riceScore)}15 0%, ${getScoreColor(idea.riceScore)}30 100%)`,
          borderRadius: '16px',
          padding: '1.25rem',
          minWidth: '140px',
          textAlign: 'center',
          marginLeft: '1.5rem'
        }}>
          <div style={{
            fontSize: '0.75rem',
            color: '#64748b',
            fontWeight: '600',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            marginBottom: '0.5rem'
          }}>
            RICE Score
          </div>
          <div style={{
            fontSize: '3rem',
            fontWeight: '800',
            color: getScoreColor(idea.riceScore),
            lineHeight: '1'
          }}>
            {idea.riceScore}
          </div>
          <div style={{
            fontSize: '0.75rem',
            color: getScoreColor(idea.riceScore),
            fontWeight: '700',
            marginTop: '0.5rem'
          }}>
            {getPriorityLabel(idea.riceScore)}
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
        gap: '1rem',
        margin: '1.5rem 0',
        padding: '1.5rem',
        background: '#f8fafc',
        borderRadius: '12px'
      }}>
        <MetricBox icon={<Users size={18} />} label="Reach" value={`${idea.reach.toLocaleString()}`} />
        <MetricBox icon={<TrendingUp size={18} />} label="Impact" value={idea.impact} />
        <MetricBox icon={<Check size={18} />} label="Confidence" value={`${idea.confidence}%`} />
        <MetricBox icon={<Clock size={18} />} label="Effort" value={`${idea.effort} PM`} />
        <MetricBox icon={<ArrowUpRight size={18} />} label="ROI" value={`${idea.roi}%`} color="#0a4d8f" />
      </div>

      {/* Financial ROI Section */}
      {idea.financialROI && (
        <div style={{
          margin: '1.5rem 0',
          padding: '1.5rem',
          background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
          borderRadius: '12px',
          border: '2px solid #10b98130'
        }}>
          <h4 style={{
            margin: '0 0 1rem',
            fontSize: '1rem',
            fontWeight: '700',
            color: '#1e293b',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            💰 Business Impact Forecast
          </h4>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '1rem'
          }}>
            <BusinessMetric
              label="Financial ROI"
              value={`${idea.financialROI.roiPercentage}%`}
              positive={idea.financialROI.roiPercentage > 0}
            />
            <BusinessMetric
              label="Net Gain/Loss"
              value={`£${Math.abs(idea.financialROI.netGain).toLocaleString()}`}
              positive={idea.financialROI.netGain > 0}
            />
            <BusinessMetric
              label="Payback Period"
              value={`${idea.paybackPeriod} months`}
              positive={true}
            />
            <BusinessMetric
              label="Year 1 Value"
              value={`£${Math.abs(idea.firstYearValue).toLocaleString()}`}
              positive={idea.firstYearValue > 0}
            />
          </div>
          <div style={{
            marginTop: '1rem',
            padding: '1rem',
            background: 'white',
            borderRadius: '8px',
            fontSize: '0.85rem',
            color: '#64748b'
          }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
              <div>
                <strong style={{ color: '#1e293b' }}>Revenue:</strong> £{(idea.revenueIncrease || 0).toLocaleString()}/yr
              </div>
              <div>
                <strong style={{ color: '#1e293b' }}>Savings:</strong> £{(idea.costSavings || 0).toLocaleString()}/yr
              </div>
              <div>
                <strong style={{ color: '#1e293b' }}>Cost:</strong> £{(idea.implementationCost || 0).toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: '1rem',
        borderTop: '1px solid #e2e8f0'
      }}>
        <div style={{ fontSize: '0.875rem', color: '#64748b' }}>
          Submitted by <strong style={{ color: '#1e293b' }}>{idea.submittedBy}</strong> on{' '}
          {new Date(idea.submittedDate).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
          })}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {idea.status === 'submitted' && (
            <>
              <button
                onClick={() => onStatusChange(idea.id, 'approved')}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#10b981',
                  color: 'white',
                  fontWeight: '600',
                  cursor: 'pointer',
                  fontSize: '0.875rem'
                }}
              >
                Approve
              </button>
              <button
                onClick={() => onStatusChange(idea.id, 'declined')}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#ef4444',
                  color: 'white',
                  fontWeight: '600',
                  cursor: 'pointer',
                  fontSize: '0.875rem'
                }}
              >
                Decline
              </button>
            </>
          )}
          {idea.status === 'approved' && (
            <button
              onClick={() => onStatusChange(idea.id, 'in-progress')}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                border: 'none',
                background: '#3b82f6',
                color: 'white',
                fontWeight: '600',
                cursor: 'pointer',
                fontSize: '0.875rem'
              }}
            >
              Start Work
            </button>
          )}
          <button
            onClick={() => onDelete(idea.id)}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              border: '2px solid #e2e8f0',
              background: 'white',
              color: '#64748b',
              fontWeight: '600',
              cursor: 'pointer',
              fontSize: '0.875rem'
            }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function MetricBox({ icon, label, value, color = '#64748b' }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{
        color: color,
        marginBottom: '0.25rem',
        display: 'flex',
        justifyContent: 'center'
      }}>
        {icon}
      </div>
      <div style={{
        fontSize: '0.75rem',
        color: '#64748b',
        marginBottom: '0.25rem',
        fontWeight: '600'
      }}>
        {label}
      </div>
      <div style={{
        fontSize: '1.25rem',
        fontWeight: '700',
        color: '#1e293b'
      }}>
        {value}
      </div>
    </div>
  );
}

function BusinessMetric({ label, value, positive }) {
  const color = positive ? '#10b981' : '#ef4444';
  return (
    <div style={{
      background: 'white',
      padding: '1rem',
      borderRadius: '8px',
      textAlign: 'center',
      border: `2px solid ${color}20`
    }}>
      <div style={{
        fontSize: '0.7rem',
        color: '#64748b',
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        marginBottom: '0.5rem'
      }}>
        {label}
      </div>
      <div style={{
        fontSize: '1.5rem',
        fontWeight: '800',
        color: color
      }}>
        {value}
      </div>
    </div>
  );
}

function BusinessSettingsPanel({ config, onSave, onClose }) {
  const [settings, setSettings] = useState(config);

  const handleSave = () => {
    onSave(settings);
    onClose();
  };

  return (
    <div style={{
      background: 'white',
      borderRadius: '24px',
      padding: '3rem',
      marginBottom: '2rem',
      boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
      animation: 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '2rem' }}>
        <div>
          <h2 style={{
            margin: '0 0 0.5rem',
            fontSize: '1.875rem',
            fontWeight: '700',
            color: '#1e293b'
          }}>
            ⚙️ Business Configuration
          </h2>
          <p style={{
            margin: 0,
            color: '#64748b',
            fontSize: '1rem'
          }}>
            Configure your business metrics to enable smart ROI calculations
          </p>
        </div>
        <button
          onClick={onClose}
          style={{
            background: '#f1f5f9',
            border: 'none',
            borderRadius: '8px',
            padding: '0.5rem',
            cursor: 'pointer',
            fontSize: '1.25rem'
          }}
        >
          ✕
        </button>
      </div>

      <div style={{
        background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
        padding: '1.5rem',
        borderRadius: '12px',
        marginBottom: '2rem',
        border: '2px solid #fbbf2430'
      }}>
        <div style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>💡 How Auto-Calculate Works</div>
        <div style={{ fontSize: '0.875rem', color: '#78350f', lineHeight: '1.6' }}>
          These settings power the smart ROI calculations. Based on your inputs (Reach, Impact, Effort, Category), 
          the tool will automatically estimate revenue gains, cost savings, implementation costs, and time to ROI 
          using industry-standard formulas and your specific business metrics.
        </div>
      </div>

      <div style={{ display: 'grid', gap: '2rem' }}>
        <div style={{
          background: '#f8fafc',
          padding: '1.5rem',
          borderRadius: '12px'
        }}>
          <h3 style={{
            margin: '0 0 0.5rem',
            fontSize: '1.125rem',
            fontWeight: '700',
            color: '#1e293b'
          }}>
            📦 Coeus SEP Product Settings
          </h3>
          <p style={{ margin: '0 0 1rem', fontSize: '0.875rem', color: '#64748b' }}>
            Per-user subscription model (£/user/month)
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <FormField
              label="Price Per User (Monthly)"
              type="number"
              value={settings.coeusPricePerUser}
              onChange={(e) => setSettings({...settings, coeusPricePerUser: parseFloat(e.target.value)})}
              placeholder="£"
              helper="Monthly subscription price per Coeus user"
              min="0"
            />
            <FormField
              label="Average Users Per Customer"
              type="number"
              value={settings.coeusAvgUsersPerCustomer}
              onChange={(e) => setSettings({...settings, coeusAvgUsersPerCustomer: parseFloat(e.target.value)})}
              placeholder="10"
              helper="Typical number of users per Coeus customer"
              min="1"
            />
          </div>
        </div>

        <div style={{
          background: '#f8fafc',
          padding: '1.5rem',
          borderRadius: '12px'
        }}>
          <h3 style={{
            margin: '0 0 0.5rem',
            fontSize: '1.125rem',
            fontWeight: '700',
            color: '#1e293b'
          }}>
            🔄 Fusion Product Settings
          </h3>
          <p style={{ margin: '0 0 1rem', fontSize: '0.875rem', color: '#64748b' }}>
            Fixed annual pricing, unlimited usage
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <FormField
              label="Annual Price"
              type="number"
              value={settings.fusionAnnualPrice}
              onChange={(e) => setSettings({...settings, fusionAnnualPrice: parseFloat(e.target.value)})}
              placeholder="£"
              helper="Fixed annual price for Fusion"
              min="0"
            />
            <FormField
              label="Current Active Customers"
              type="number"
              value={settings.fusionAvgCustomersServed}
              onChange={(e) => setSettings({...settings, fusionAvgCustomersServed: parseFloat(e.target.value)})}
              placeholder="50"
              helper="Number of customers currently using Fusion"
              min="0"
            />
          </div>
        </div>

        <div style={{
          background: '#f8fafc',
          padding: '1.5rem',
          borderRadius: '12px'
        }}>
          <h3 style={{
            margin: '0 0 1rem',
            fontSize: '1.125rem',
            fontWeight: '700',
            color: '#1e293b'
          }}>
            📊 Shared Business Metrics
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <FormField
              label="Customer Acquisition Cost"
              type="number"
              value={settings.avgCustomerAcquisitionCost}
              onChange={(e) => setSettings({...settings, avgCustomerAcquisitionCost: parseFloat(e.target.value)})}
              placeholder="£"
              helper="Cost to acquire one new customer"
              min="0"
            />
            <FormField
              label="Average Customer Lifetime (Months)"
              type="number"
              value={settings.avgCustomerLifetimeMonths}
              onChange={(e) => setSettings({...settings, avgCustomerLifetimeMonths: parseFloat(e.target.value)})}
              placeholder="24"
              helper="How long customers typically stay"
              min="1"
            />
            <FormField
              label="Annual Churn Rate"
              type="number"
              value={settings.avgChurnRate}
              onChange={(e) => setSettings({...settings, avgChurnRate: parseFloat(e.target.value)})}
              placeholder="0.15"
              helper="Percentage of customers lost per year (0.15 = 15%)"
              min="0"
              max="1"
              step="0.01"
            />
          </div>
        </div>

        <div style={{
          background: '#f8fafc',
          padding: '1.5rem',
          borderRadius: '12px'
        }}>
          <h3 style={{
            margin: '0 0 1rem',
            fontSize: '1.125rem',
            fontWeight: '700',
            color: '#1e293b'
          }}>
            👥 Team & Infrastructure Costs
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <FormField
              label="Average Developer Salary (Annual)"
              type="number"
              value={settings.avgDeveloperCost}
              onChange={(e) => setSettings({...settings, avgDeveloperCost: parseFloat(e.target.value)})}
              placeholder="£"
              helper="Annual salary per developer"
              min="0"
            />
            <FormField
              label="Overhead Multiplier"
              type="number"
              value={settings.overheadMultiplier}
              onChange={(e) => setSettings({...settings, overheadMultiplier: parseFloat(e.target.value)})}
              placeholder="1.5"
              helper="Multiplier for benefits, tools, office (typically 1.3-1.7)"
              min="1"
              step="0.1"
            />
            <FormField
              label="Infrastructure Cost Per Month"
              type="number"
              value={settings.infrastructureCostPerMonth}
              onChange={(e) => setSettings({...settings, infrastructureCostPerMonth: parseFloat(e.target.value)})}
              placeholder="£"
              helper="Monthly cloud, hosting, and tool costs"
              min="0"
            />
          </div>
        </div>

        <div style={{
          background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
          padding: '1.5rem',
          borderRadius: '12px',
          border: '2px solid #10b98130'
        }}>
          <h4 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: '700', color: '#1e293b' }}>
            📊 Example Calculation Preview
          </h4>
          <div style={{ fontSize: '0.875rem', color: '#064e3b', lineHeight: '1.6' }}>
            For a feature with <strong>1,000 users reach</strong>, <strong>2.0 impact</strong>, <strong>3 person-months effort</strong>, and <strong>Both Products</strong>:
            <ul style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>
              <li><strong>Implementation Cost:</strong> £{((settings.avgDeveloperCost / 12) * settings.overheadMultiplier * 3 + settings.infrastructureCostPerMonth * 3).toLocaleString()}</li>
              <li><strong>Coeus SEP Revenue:</strong> £{(1000 * 0.25 * settings.coeusPricePerUser * 12).toLocaleString()}/year (250 new users at £{settings.coeusPricePerUser}/month)</li>
              <li><strong>Fusion Revenue:</strong> £{(2 * settings.fusionAnnualPrice).toLocaleString()}/year (2 new customers)</li>
              <li><strong>Total Annual Revenue:</strong> £{((1000 * 0.25 * settings.coeusPricePerUser * 12) + (2 * settings.fusionAnnualPrice)).toLocaleString()}</li>
              <li><strong>ROI:</strong> {((((1000 * 0.25 * settings.coeusPricePerUser * 12) + (2 * settings.fusionAnnualPrice)) / ((settings.avgDeveloperCost / 12) * settings.overheadMultiplier * 3 + settings.infrastructureCostPerMonth * 3) - 1) * 100).toFixed(0)}%</li>
            </ul>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
        <button
          onClick={handleSave}
          style={{
            background: 'linear-gradient(135deg, #0a4d8f 0%, #0891b2 100%)',
            color: 'white',
            border: 'none',
            padding: '1rem 2rem',
            borderRadius: '12px',
            fontSize: '1rem',
            fontWeight: '600',
            cursor: 'pointer',
            flex: 1,
            boxShadow: '0 4px 12px rgba(102, 126, 234, 0.4)'
          }}
        >
          Save Configuration
        </button>
        <button
          onClick={onClose}
          style={{
            background: '#f1f5f9',
            color: '#64748b',
            border: 'none',
            padding: '1rem 2rem',
            borderRadius: '12px',
            fontSize: '1rem',
            fontWeight: '600',
            cursor: 'pointer'
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}