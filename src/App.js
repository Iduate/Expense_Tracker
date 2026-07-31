import React, { useState } from "react";
import Expense from "./component/Expenses/Expense";
import NewExpense from "./component/NewExpense/NewExpense";
import Checkout from "./component/Checkout/Checkout";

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
  const [showCheckout, setShowCheckout] = useState(false);

  const addExpenseHandler = expense => {
    setExpenses(prevExpenses => {
      return [expense, ...prevExpenses];
    });
  };

  const toggleCheckoutHandler = () => {
    setShowCheckout((prev) => !prev);
  };

  return (
    <div>
      <NewExpense onAddExpense={addExpenseHandler} />
      <div style={{ textAlign: "center", margin: "1rem" }}>
        <button
          style={{
            font: "inherit",
            cursor: "pointer",
            padding: "0.75rem 1.5rem",
            border: "1px solid #40005d",
            backgroundColor: "#40005d",
            color: "white",
            borderRadius: "12px",
            fontWeight: "bold",
          }}
          onClick={toggleCheckoutHandler}
        >
          {showCheckout ? "close checkout" : "proceed to checkout"}
        </button>
      </div>
      {showCheckout && <Checkout />}
      <Expense items={expenses} />
    </div>
  );
}

export default App;
