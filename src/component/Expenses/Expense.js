import "./Expense.css";
import Card from "../UI/Card";
import ExpenseFilter from "./ExpenseFilter";
import React, { useState }  from "react";
import ExpensesList from "./ExpensesList";
import ExpensesChart from "./ExpensesChart.js";
import Checkout from "../Checkout/Checkout";

function Expense(props) {
  const [filteredYear, setFilteredYear] = useState("2020");
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const filterChangeHandler = (selectedYear) => {
    setFilteredYear(selectedYear);
  };

  const startCheckoutHandler = () => {
    setIsCheckingOut(true);
  };

  const stopCheckoutHandler = () => {
    setIsCheckingOut(false);
  };

  const checkoutSuccessHandler = () => {
    setIsCheckingOut(false);
  };

  const filteredExpenses = props.items.filter((expense) => {
    return expense.date.getFullYear().toString() === filteredYear;
  });

  return (
    <div>
      <Card className="expenses">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <ExpenseFilter
            selected={filteredYear}
            onChangeFilter={filterChangeHandler}
          />
          {filteredExpenses.length > 0 && (
            <button
              style={{
                font: "inherit",
                cursor: "pointer",
                padding: "0.5rem 1.5rem",
                border: "1px solid #40005d",
                backgroundColor: "#40005d",
                color: "white",
                borderRadius: "12px",
                fontWeight: "bold"
              }}
              onClick={startCheckoutHandler}
            >
              Proceed to Checkout
            </button>
          )}
        </div>
        <ExpensesChart expense={filteredExpenses} />
        <ExpensesList items={filteredExpenses} />
      </Card>
      {isCheckingOut && (
        <Checkout
          items={filteredExpenses}
          onClose={stopCheckoutHandler}
          onCheckoutSuccess={checkoutSuccessHandler}
        />
      )}
    </div>
  );
}

export default Expense;
