import { createRoot } from "react-dom/client";

function TestApp() {
  return (
    <div style={{ padding: "20px", backgroundColor: "#f0f0f0" }}>
      <h1>Test App Working!</h1>
      <p>React is rendering correctly</p>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<TestApp />);