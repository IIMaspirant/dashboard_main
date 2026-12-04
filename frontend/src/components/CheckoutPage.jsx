import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';

export default function CheckoutPage() {
  const { selectedCourse, handleEnrollCourse, currentUser } = useApp();
  const navigate = useNavigate();

  const isUserAuthenticated = Boolean(currentUser && currentUser.email);

  const [name, setName] = useState(currentUser?.name || "");
  const [email, setEmail] = useState(currentUser?.email || "");
  const [phone, setPhone] = useState("");
  const [cohort, setCohort] = useState("CAT 2026");
  const [paymentMethod, setPaymentMethod] = useState("UPI");

  if (!selectedCourse) {
    return (
      <div className="py-20 text-center space-y-4 font-mono">
        <p className="text-sm text-gray-500 dark:text-gray-400">No course selected for enrollment.</p>
        <button 
          onClick={() => navigate('/dashboard')} 
          className="bg-black dark:bg-white text-white dark:text-black px-6 py-2 text-xs font-bold uppercase tracking-widest font-mono cursor-pointer hover:opacity-90 transition-opacity"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  // Require user to sign in BEFORE taking enrollment/payment details
  if (!isUserAuthenticated) {
    return (
      <div className="p-6 md:p-12 max-w-[40.625rem] mx-auto w-full text-center space-y-6 my-12 animate-fadeIn font-mono">
        <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-8 space-y-6 shadow-sm transition-colors">
          <div className="w-14 h-14 bg-black dark:bg-white text-white dark:text-black mx-auto flex items-center justify-center rounded-full">
            <span className="material-symbols-outlined text-3xl">lock</span>
          </div>

          <div className="space-y-2">
            <h2 className="font-display font-black text-xl text-black dark:text-white uppercase tracking-tight">
              Sign In Required to Enroll
            </h2>
            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed max-w-md mx-auto">
              Please sign in to your IIMaspirant account before entering your enrollment details for <strong className="text-black dark:text-white font-bold">{selectedCourse.title}</strong>. 
              Signing in guarantees your course access, live masterclasses, and invoice receipt are linked directly to your student account.
            </p>
          </div>

          <div className="border-t border-gray-200 dark:border-zinc-800 pt-6 flex flex-col sm:flex-row justify-center gap-3">
            <button
              onClick={() => navigate('/auth/sign-in')}
              className="bg-black dark:bg-white text-white dark:text-black px-8 py-3 text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-opacity active:scale-95 border border-black dark:border-white font-mono cursor-pointer"
            >
              Sign In / Register to Enroll →
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="border border-black dark:border-white/30 bg-white dark:bg-zinc-900 text-black dark:text-white px-6 py-3 text-xs font-bold uppercase tracking-widest hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors active:scale-95 font-mono cursor-pointer"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !/^\+?[\d\s\-()]{8,16}$/.test(phone.trim())) {
      alert("Please enter a valid name, email address, and mobile number.");
      return;
    }
    alert(
      `Enrollment request recorded for ${selectedCourse.title}. Online payment checkout is disabled until a payment gateway is connected — please contact support@iimaspirant.in after payment so an administrator can grant access in the Student Directory.`
    );
    navigate('/dashboard');
  };

  return (
    <div className="p-6 md:p-12 max-w-[62.5rem] mx-auto w-full space-y-8 animate-fadeIn">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-black text-black dark:text-white uppercase tracking-tight">Order Summary</h1>
        <p className="text-xs text-gray-500 dark:text-gray-400 font-mono uppercase tracking-wider">Configure Student Profile & Review Pricing</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Checkout Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-6 md:p-8 space-y-6 transition-colors">
          <h3 className="font-display font-bold text-sm uppercase tracking-widest border-b border-black dark:border-white/20 pb-2 text-black dark:text-white">
            1. Student Registration Details
          </h3>

          <div className="space-y-4 text-xs font-bold uppercase">
            <div className="space-y-1">
              <label htmlFor="chk-name" className="block text-[0.625rem] text-gray-500 dark:text-gray-400 tracking-wider">Full Name</label>
              <input
                id="chk-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ayush Mishra"
                className="w-full border border-black dark:border-zinc-700 bg-white dark:bg-zinc-900 text-black dark:text-white p-3 text-xs outline-none focus:border-2 font-sans"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="chk-email" className="block text-[0.625rem] text-gray-500 dark:text-gray-400 tracking-wider">Email Address</label>
                <input
                  id="chk-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. student@iimaspirant.in"
                  className="w-full border border-black dark:border-zinc-700 bg-white dark:bg-zinc-900 text-black dark:text-white p-3 text-xs outline-none focus:border-2 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="chk-phone" className="block text-[0.625rem] text-gray-500 dark:text-gray-400 tracking-wider">Mobile Number</label>
                <input
                  id="chk-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                  className="w-full border border-black dark:border-zinc-700 bg-white dark:bg-zinc-900 text-black dark:text-white p-3 text-xs outline-none focus:border-2 font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="chk-cohort" className="block text-[0.625rem] text-gray-500 dark:text-gray-400 tracking-wider">Target Examination Cohort</label>
              <select
                id="chk-cohort"
                value={cohort}
                onChange={(e) => setCohort(e.target.value)}
                className="w-full border border-black dark:border-zinc-700 p-3 text-xs outline-none focus:border-2 font-sans bg-white dark:bg-zinc-900 text-black dark:text-white"
              >
                <option value="CAT 2026">CAT 2026 (November 2026)</option>
                <option value="CAT 2025">CAT 2025 (November 2025)</option>
                <option value="GMAT Focus">GMAT Focus Edition</option>
                <option value="XAT 2025">XAT 2025 (January 2025)</option>
              </select>
            </div>
          </div>

          <h3 className="font-display font-bold text-sm uppercase tracking-widest border-b border-black dark:border-white/20 pb-2 text-black dark:text-white pt-4">
            2. Payment Method Scaffolding
          </h3>

          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center text-[0.625rem] font-bold uppercase font-mono">
              <button 
                type="button"
                onClick={() => setPaymentMethod("UPI")}
                className={`p-3 border cursor-pointer transition-colors ${paymentMethod === "UPI" ? "bg-black dark:bg-white text-white dark:text-black border-black dark:border-white" : "bg-white dark:bg-zinc-900 text-black dark:text-white border-gray-300 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800"}`}
              >
                UPI (GPay/PhonePe)
              </button>
              <button 
                type="button"
                onClick={() => setPaymentMethod("Card")}
                className={`p-3 border cursor-pointer transition-colors ${paymentMethod === "Card" ? "bg-black dark:bg-white text-white dark:text-black border-black dark:border-white" : "bg-white dark:bg-zinc-900 text-black dark:text-white border-gray-300 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800"}`}
              >
                Card (Visa/MC)
              </button>
              <button 
                type="button"
                onClick={() => setPaymentMethod("Net")}
                className={`p-3 border cursor-pointer transition-colors ${paymentMethod === "Net" ? "bg-black dark:bg-white text-white dark:text-black border-black dark:border-white" : "bg-white dark:bg-zinc-900 text-black dark:text-white border-gray-300 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800"}`}
              >
                Net Banking
              </button>
            </div>

            <div className="bg-surface-low dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 p-4 text-[0.6875rem] text-gray-600 dark:text-gray-400 font-mono leading-relaxed">
              Online payment gateway integration is currently disabled. Course and mock test access is granted manually by administration once payment is verified via support@iimaspirant.in.
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-black dark:bg-white text-white dark:text-black py-4 text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-opacity active:scale-95 font-mono cursor-pointer"
          >
            Request Manual Enrollment Verification
          </button>
        </form>

        {/* Pricing Summary Column */}
        <div className="lg:col-span-5 space-y-6">
          <div className="border border-black dark:border-white/20 bg-white dark:bg-[#181818] p-6 space-y-4 transition-colors">
            <h3 className="font-display font-bold text-sm uppercase tracking-widest border-b border-black dark:border-white/20 pb-2 text-black dark:text-white">
              Review Purchase
            </h3>

            <div className="flex gap-4">
              <img 
                src={selectedCourse.image} 
                alt={selectedCourse.title} 
                className="w-16 h-16 object-cover border border-gray-200 dark:border-zinc-700"
              />
              <div className="space-y-1">
                <span className="text-[0.5625rem] font-bold border border-black dark:border-white/30 px-1.5 py-0.2 uppercase font-mono bg-surface-low dark:bg-zinc-900 text-black dark:text-white">
                  {selectedCourse.category}
                </span>
                <h4 className="font-display font-bold text-xs uppercase leading-tight text-black dark:text-white line-clamp-2">
                  {selectedCourse.title}
                </h4>
                <p className="text-[0.625rem] text-gray-500 dark:text-gray-400 font-mono">By {selectedCourse.instructor}</p>
              </div>
            </div>

            <div className="border-t border-gray-200 dark:border-zinc-800 pt-4 space-y-2.5 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-gray-400">COURSE TUITION:</span>
                <span className="font-bold text-black dark:text-white">₹{selectedCourse.price.toLocaleString('en-IN')}.00</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">PLATFORM REGISTRATION FEE:</span>
                <span className="font-bold text-black dark:text-white">₹999.00</span>
              </div>
              <div className="flex justify-between text-green-700 dark:text-green-400">
                <span>LAUNCH COHORT FEE WAIVER:</span>
                <span>-₹999.00</span>
              </div>
              <div className="flex justify-between text-gray-400 text-[0.625rem]">
                <span>ESTIMATED TAX (GST 18%):</span>
                <span>INCLUDED</span>
              </div>
              <div className="border-t border-black dark:border-white/20 pt-3 flex justify-between font-display text-sm font-black text-black dark:text-white">
                <span>TOTAL PAYABLE:</span>
                <span>{selectedCourse.priceLabel}.00</span>
              </div>
            </div>
          </div>

          <div className="border border-black dark:border-white/20 border-dashed bg-white dark:bg-[#181818] p-6 space-y-2 text-center text-xs font-mono text-gray-500 dark:text-gray-400 transition-colors">
            <span className="material-symbols-outlined text-xl block text-black dark:text-white">verified_user</span>
            <p className="uppercase font-bold text-black dark:text-white text-[0.625rem]">Manual Enrollment Verification</p>
            <p className="text-[0.625rem] leading-relaxed">Curriculum &amp; mock access is provisioned in Firebase after fee confirmation with support@iimaspirant.in.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
