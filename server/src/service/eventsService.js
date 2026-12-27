const { SORT_OBJECT } = require("../config/sortOptions");
const filterNonDuplicate = require("../helpers/filterNonDuplicate");
const { findDuplicateEvent } = require("../helpers/findDuplicateEvent");
const includesSearchTerm = require("../helpers/includesSearchTerm");
const Event = require("../models/Event");

const getAllEvents = async () => {
  try {
    const allEvents = await Event.find().lean();

    return allEvents;
  } catch (error) {
    console.log("Get all events error: ", error);
  }
};

const createNewEvent = async (eventInfo) => {
  const duplicate = await findDuplicateEvent(eventInfo.eventName);

  if (duplicate) {
    return null;
  }

  const newEvent = await Event.create(eventInfo);

  return newEvent;
};

const getEventById = async (eventId) => {
  const existingEvent = await Event.findById(eventId).exec();

  if (!existingEvent) {
    return null;
  }

  return existingEvent;
};

const searchEvents = (allEvents, searchTerm) => {
  if (!Array.isArray(allEvents)) {
    throw new Error("Param Must be an array");
  }
  const matchingEvents = allEvents
    .filter((event) => {
      try {
        return (
          includesSearchTerm(event.eventName, searchTerm) ||
          includesSearchTerm(event.eventDescription, searchTerm)
        );
      } catch (error) {
        console.error("an error from searchEvents:", error.message);
        // console.log("an error from searchEvents:", error);
        return false; // Exclude this event from the results
      }
    })

    .map((event) => ({
      eventId: event._id,
    }));

  return matchingEvents;
};

const updateEventInfo = async (existingEvent, eventInfo) => {
  existingEvent.eventName = eventInfo.eventName;
  existingEvent.eventVenue = eventInfo.eventVenue;
  existingEvent.eventDates = eventInfo.eventDates;
  existingEvent.eventDescription = eventInfo.eventDescription;

  const existingAllShifts = existingEvent.shifts;

  eventInfo.shifts.map((returnedShift) => {
    //shiftId included from front
    const existingShift = existingAllShifts.find(
      (shift) => shift._id.toString() === returnedShift?.shiftId
    );

    // console.log(
    //   "existingShift found using returnedShfit from front: ",
    //   existingShift
    // );

    if (existingShift) {
      existingShift.shiftStart = new Date(returnedShift.shiftStart);
      existingShift.shiftEnd = new Date(returnedShift.shiftEnd);
      existingShift.shiftPositions = parseInt(returnedShift.shiftPositions);
    } else {
      existingEvent.shifts.push(returnedShift);
    }
  });

  const updatedEvent = await existingEvent.save();

  return updatedEvent;
};

const deleteEvent = async (eventId) => {
  const deletedEvent = await Event.findByIdAndDelete(eventId);

  return deletedEvent;
};

const getSignedUpVolunteers = async (shifts) => {
  if (!Array.isArray(shifts)) {
    throw new Error("shifts must be an array");
  }

  const shiftVolunteers = shifts.map((shift) => {
    return { shiftId: shift._id, volunteerIds: shift.signedUpVolunteers };
  });

  const allVolunIds = shifts
    .flatMap((shift) => shift.signedUpVolunteers)
    .map((volunId) => volunId.toString());

  const uniqueVolunteersIds = filterNonDuplicate(allVolunIds);

  const totalUniqueVolunteers = {
    uniqueVolunteersIds,
    count: uniqueVolunteersIds.length,
  };

  return { shiftVolunteers, totalUniqueVolunteers };
};

const filterEvents = async (filters, sort) => {
  const { venue, date, isOpen, isUpcoming } = filters;
  const filterTags = Object.entries(filters).map(([key, value]) => ({ [key]: value }));
  const now = new Date();
  const soonest = sort === SORT_OBJECT.SOONEST.sortOption;

  const query = {};
  if (venue) query.eventVenue = venue;
  // localEventDates stores Toronto dates followed by the time and zone.
  if (date) query.localEventDates = new RegExp(`^${date} `);
  if (isOpen) query.openPositions = { $gt: 0 };
  if (isUpcoming || soonest) query.eventDates = { $gt: now };

  const request = Event.find(query).select(soonest ? "_id eventDates" : "_id");
  if (sort === SORT_OBJECT.EVENT_AZ.sortOption) request.sort({ eventName: 1 });
  if (sort === SORT_OBJECT.OPENPOSITIONS.sortOption) request.sort({ openPositions: -1 });

  const events = filterTags.length ? await request.lean().exec() : [];
  // Sorting the array field in MongoDB would also consider past dates.
  const matches = events.map((event) => ({
    id: event._id.toString(),
    nextDate: soonest
      ? event.eventDates.reduce(
          (next, when) => (when > now && when < next ? when : next),
          Infinity
        )
      : null,
  }));
  if (soonest) matches.sort((a, b) => a.nextDate - b.nextDate);

  const filteredAllIds = matches.map((match) => match.id);
  const idsWithTags = filteredAllIds.map((eventId) => ({ eventId, filterTags }));
  return {
    filteredResultsByKey: Object.fromEntries(
      Object.keys(filters).map((key) => [key, filteredAllIds])
    ),
    filteredAllIds,
    idsWithTags,
    sortedIdsWithTags: idsWithTags,
  };
};

module.exports = {
  getAllEvents,
  createNewEvent,
  getEventById,
  updateEventInfo,
  deleteEvent,

  getSignedUpVolunteers,
  searchEvents,

  filterEvents,
};
