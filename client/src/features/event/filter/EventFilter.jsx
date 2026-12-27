import PropTypes from "prop-types";
import { Button, Form } from "react-bootstrap";
import DatePicker from "react-datepicker";
import format from "date-fns/format";
import parseISO from "date-fns/parseISO";
import "react-datepicker/dist/react-datepicker.css";

const EventFilter = ({ filters, setFilters, onFilter, disabled }) => {
  const { isOpen = false, isUpcoming = false, venue = "", date = "" } = filters;
  const update = (key, value) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const venueOptionsSelect = (
    <Form.Select
      value={venue}
      aria-label="Campus"
      name="venueFilter"
      onChange={(e) => update("venue", e.target.value)}
    >
      <option value={""}> - Select Campus -</option>
      <option value={"Casa Loma"}>Casa Loma</option>
      <option value={"St James"}>St James</option>
      <option value={"Waterfront"}>Waterfront</option>
      <option value={"External"}>External</option>
    </Form.Select>
  );

  const isOpenButton = (
    <Form.Group controlId="isOpenFilter" className=" my-1 ">
      <Form.Check
        type="checkbox"
        onChange={(e) => update("isOpen", e.target.checked)}
        checked={isOpen}
        label="Open positions only"
      ></Form.Check>
    </Form.Group>
  );

  const isUpcomingButton = (
    <Form.Group controlId="isUpcomingFilter" className=" my-1 ">
      <Form.Check
        type="checkbox"
        onChange={(e) => update("isUpcoming", e.target.checked)}
        checked={isUpcoming}
        label="Upcoming events only"
      ></Form.Check>
    </Form.Group>
  );

  const datePicker = (
    <Form.Group className="my-1">
      <Form.Label>Date Filter</Form.Label>

      <DatePicker
        className="mx-2"
        isClearable={true}
        showIcon={true}
        selected={date ? parseISO(date) : null}
        onChange={(value) =>
          update("date", value ? format(value, "yyyy-MM-dd") : "")
        }
        dateFormat="yyyy-MM-dd"
        minDate={new Date()}
        placeholderText="Select a date"
      />
    </Form.Group>
  );

  const filterSubmitButton = (
    <Button onClick={onFilter} disabled={disabled}>
      Search With Filter
    </Button>
  );

  return (
    <>
      {venueOptionsSelect}
      {isOpenButton}
      {isUpcomingButton}
      {datePicker}
      {filterSubmitButton}
    </>
  );
};

EventFilter.propTypes = {
  filters: PropTypes.shape({
    isOpen: PropTypes.bool,
    isUpcoming: PropTypes.bool,
    venue: PropTypes.string,
    date: PropTypes.string,
  }).isRequired,
  setFilters: PropTypes.func.isRequired,
  onFilter: PropTypes.func.isRequired,
  disabled: PropTypes.bool.isRequired,
};

export default EventFilter;
