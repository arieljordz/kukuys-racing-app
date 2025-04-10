import React, { useState, useEffect } from "react";
import { Navbar, Nav, Dropdown, Modal, Button, Form } from "react-bootstrap";
import { FiSettings } from "react-icons/fi"; // Gear icon from react-icons
import { toast } from "react-toastify";

const NavigationBar = ({handleStorageChange}) => {
  // State to control the modal visibility and names input
  const [showModal, setShowModal] = useState(false);
  const [names, setNames] = useState(""); // State to hold the names input

  // Function to open the modal
  const handleNamesClick = () => {
    setShowModal(true); // Show the modal when "Names" is clicked
  };

  // Function to close the modal
  const handleCloseModal = () => {
    setShowModal(false); // Close the modal
  };

  // Handle change in names input
  const handleNamesChange = (event) => {
    setNames(event.target.value);
  };

  // Function to save names to local storage
  const saveNames = () => {
    // Split names by newline to create an array
    const namesArray = names.split("\n").map((name) => name.trim()).filter((name) => name !== "");
    localStorage.setItem("playerNames", JSON.stringify(namesArray)); // Save the names array to localStorage
    toast.success("Players saved successfully.");
    handleCloseModal(); // Close the modal after saving
    handleStorageChange();
  };

  // Load names from localStorage on component mount
  useEffect(() => {
    const storedNames = localStorage.getItem("playerNames"); // Get raw stored names
    if (storedNames) {
      // If storedNames is a valid string, parse it as JSON and join it into a string with newlines
      try {
        const validStoredNames = JSON.parse(storedNames);
        if (Array.isArray(validStoredNames)) {
          setNames(validStoredNames.join("\n")); // Join the array items into a string with newlines
        }
      } catch (error) {
        console.error("Error parsing stored names:", error);
      }
    }
  }, []);

  return (
    <>
      <Navbar bg="dark" variant="dark" expand="lg">
        <Navbar.Brand className="ms-4">KUKUYS</Navbar.Brand>
        <Navbar.Toggle aria-controls="navbar-nav" />
        <Navbar.Collapse className="me-4" id="navbar-nav">
          <Nav className="ms-auto">
            {/* Dropdown with Gear Icon */}
            <Dropdown align="end">
              {/* Custom trigger with no arrow */}
              <Dropdown.Toggle
                as="div" // Custom element for the toggle (no arrow)
                id="dropdown-settings"
                style={{
                  color: "white",
                  fontSize: "1.5rem",
                  cursor: "pointer", // Make it clickable
                }}
              >
                <FiSettings /> {/* Gear icon */}
              </Dropdown.Toggle>

              {/* Dropdown menu with 'dropdown-menu-start' class */}
              <Dropdown.Menu className="dropdown-menu-start">
                <Dropdown.Item href="#" onClick={handleNamesClick}>
                  Names
                </Dropdown.Item>
                <Dropdown.Item href="#/theme">Theme</Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          </Nav>
        </Navbar.Collapse>
      </Navbar>

      {/* Modal */}
      <Modal
        show={showModal}
        onHide={handleCloseModal}
        backdrop="static"
        keyboard={false}
      >
        <Modal.Header closeButton>
          <Modal.Title>Names</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {/* Add your content here */}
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
          <Button variant="secondary" onClick={handleCloseModal}>
            Close
          </Button>
          <Button variant="primary" onClick={saveNames}>
            Save
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};

export default NavigationBar;
