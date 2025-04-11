import React, { useState, useEffect } from "react";
import { Navbar, Nav, Dropdown, Modal, Button, Form } from "react-bootstrap";
import { FiSettings, FiUser, FiClock } from "react-icons/fi";
import { FaCoffee } from "react-icons/fa";
import { toast } from "react-toastify";

const NavigationBar = ({ onRefresh }) => {
  // Modal states
  const [showNamesModal, setShowNamesModal] = useState(false);
  const [showTimerModal, setShowTimerModal] = useState(false);
  const [showCoffeeModal, setShowCoffeeModal] = useState(false);

  // Player names input
  const [names, setNames] = useState("");

  // Timer state (seconds)
  const [timerValue, setTimerValue] = useState(30); // default 30 seconds

  // Show modals
  const handleNamesClick = () => setShowNamesModal(true);
  const handleTimerClick = () => setShowTimerModal(true);
  const handleCoffeeClick = () => setShowCoffeeModal(true);

  // Close modals
  const handleCloseNamesModal = () => setShowNamesModal(false);
  const handleCloseTimerModal = () => setShowTimerModal(false);
  const handleCloseCoffeeModal = () => setShowCoffeeModal(false);

  // Input change handlers
  const handleNamesChange = (e) => setNames(e.target.value);
  const handleTimerChange = (e) => setTimerValue(Number(e.target.value));

  const saveNames = () => {
    const namesArray = names
      .split("\n")
      .map((name) => name.trim())
      .filter((name) => name !== "");

    localStorage.setItem("playerNames", JSON.stringify(namesArray));
    toast.success("Players saved successfully.");
    handleCloseNamesModal();

    // Trigger refresh
    if (onRefresh) onRefresh();
  };

  const saveTimer = () => {
    if (isNaN(timerValue) || timerValue <= 0) {
      toast.error("Please enter a valid timer value (in seconds).");
      return;
    }

    localStorage.setItem("raceTimer", timerValue);
    toast.success("Timer saved successfully.");
    handleCloseTimerModal();

    // Trigger refresh
    if (onRefresh) onRefresh();
  };

  // Shuffle function for names
  const shuffleNames = () => {
    const namesArray = names
      .split("\n")
      .map((name) => name.trim())
      .filter((name) => name !== "");

    // Fisher-Yates shuffle algorithm
    for (let i = namesArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [namesArray[i], namesArray[j]] = [namesArray[j], namesArray[i]];
    }

    setNames(namesArray.join("\n"));
  };

  // Load from local storage
  useEffect(() => {
    const storedNames = localStorage.getItem("playerNames");
    const storedTimer = localStorage.getItem("raceTimer");

    if (storedNames) {
      try {
        const parsedNames = JSON.parse(storedNames);
        if (Array.isArray(parsedNames)) {
          setNames(parsedNames.join("\n"));
        }
      } catch (error) {
        console.error("Error parsing playerNames:", error);
      }
    }

    if (storedTimer && !isNaN(storedTimer)) {
      setTimerValue(Number(storedTimer));
    }
  }, []);

  return (
    <>
      <Navbar bg="dark" variant="dark" expand="lg">
        <Navbar.Brand className="ms-4">KUKUYS</Navbar.Brand>
        <Navbar.Toggle aria-controls="navbar-nav" />
        <Navbar.Collapse className="me-4" id="navbar-nav">
          <Nav className="ms-auto">
            <Dropdown align="end">
              <Dropdown.Toggle
                as="div"
                id="dropdown-settings"
                style={{
                  color: "white",
                  fontSize: "1.5rem",
                  cursor: "pointer",
                }}
              >
                <FiSettings />
              </Dropdown.Toggle>
              <Dropdown.Menu className="dropdown-menu-start">
                <Dropdown.Item href="#" onClick={handleNamesClick}>
                  <FiUser className="me-2" />
                  Names
                </Dropdown.Item>
                <Dropdown.Item href="#" onClick={handleTimerClick}>
                  <FiClock className="me-2" />
                  Timer
                </Dropdown.Item>
                <Dropdown.Item href="#" onClick={handleCoffeeClick}>
                  <FaCoffee className="me-2" />
                  Coffee
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          </Nav>
        </Navbar.Collapse>
      </Navbar>
      {/* Names Modal */}
      <Modal
        show={showNamesModal}
        onHide={handleCloseNamesModal}
        backdrop="static"
        keyboard={false}
      >
        <Modal.Header closeButton>
          <Modal.Title>Player Names</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group controlId="namesInput">
              <Form.Label>Enter Names</Form.Label>
              <Form.Control
                as="textarea"
                rows={12}
                value={names}
                onChange={handleNamesChange}
                placeholder="Enter names here (one per line)"
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseNamesModal}>
            Close
          </Button>
          <Button variant="secondary" onClick={shuffleNames}>
            Shuffle
          </Button>
          <Button variant="primary" onClick={saveNames}>
            Save
          </Button>
        </Modal.Footer>
      </Modal>
      {/* Timer Modal */}
      <Modal
        show={showTimerModal}
        onHide={handleCloseTimerModal}
        backdrop="static"
        keyboard={false}
      >
        <Modal.Header closeButton>
          <Modal.Title>Set Race Timer</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group controlId="timerInput">
              <Form.Label>Timer (seconds)</Form.Label>
              <Form.Control
                type="number"
                value={timerValue}
                onChange={handleTimerChange}
                min={1}
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseTimerModal}>
            Close
          </Button>
          <Button variant="primary" onClick={saveTimer}>
            Save
          </Button>
        </Modal.Footer>
      </Modal>
      {/* Coffee Modal */}
      <Modal
        show={showCoffeeModal}
        onHide={handleCloseCoffeeModal}
        backdrop="static"
        keyboard={false}
      >
        <Modal.Header closeButton>
          <Modal.Title>Baka naman! 😊</Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-center">
          <img
            src="/images/qrcode.jpg"
            alt="Coffee Time"
            className="img-fluid"
          />
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseCoffeeModal}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};

export default NavigationBar;
