import React, { useState, useEffect } from "react";
import Expense from "./component/Expenses/Expense";
import NewExpense from "./component/NewExpense/NewExpense";
import KycVerification from "./component/KycVerification/KycVerification";

const Damn = [
  {
    id: 'e1',
    title: 'Toilet Paper',
    amount: 94.12,
    date: new Date(2020, 7, 14),
  },
  { id: 'e2', title: 'New TV', amount: 799.49, date: new Date(2021, 2, 12) },
  {
    id: 'e3',
    title: 'Car Insurance',
    amount: 294.67,
    date: new Date(2021, 2, 28),
  },
  {
    id: 'e4',
    title: 'New Desk (Wooden)',
    amount: 450,
    date: new Date(2021, 5, 12),
  },
];

function App() {
  const [expenses, setExpenses] = useState(Damn);
  const [isVerified, setIsVerified] = useState(false);

  useEffect(() => {
    // Sync verification status on mount and update when changed
    const checkVerification = () => {
      const status = localStorage.getItem("deepidv_kyc_status");
      setIsVerified(status === "verified");
    };

    checkVerification();

    // Listen to storage events to keep tabs synced
    window.addEventListener("storage", checkVerification);
    return () => window.removeEventListener("storage", checkVerification);
  }, []);

  const handleVerificationSuccess = () => {
    setIsVerified(true);
  };

  const addExpenseHandler = expense => {
    if (!isVerified) {
      alert("Please complete KYC verification before adding an expense.");
      return;
    }
    setExpenses(prevExpenses => {
      return [expense, ...prevExpenses];
    });
  };

  return (
    <div>
      <KycVerification onVerificationSuccess={handleVerificationSuccess} />
      {isVerified ? (
        <NewExpense onAddExpense={addExpenseHandler} />
      ) : (
        <div style={{ textAlign: "center", margin: "2rem", color: "white" }}>
          <h3>Verification Required</h3>
          <p>Please complete identity verification above to unlock adding new expenses.</p>
        </div>
      )}
      <Expense items={expenses} />
    </div>
  );
}

export default App;
