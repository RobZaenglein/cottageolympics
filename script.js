class GameScheduler {
    constructor() {
        this.schedule = [];
        this.teamStats = {};
        this.gameStats = {};
        this.setupEventListeners();
    }
    
    initializeTeamsAndGames() {
        const numTeams = parseInt(document.getElementById('numTeams').value);
        const numGames = parseInt(document.getElementById('numGames').value);
        
        if (numTeams < 2) {
            alert('Need at least 2 teams');
            return false;
        }
        if (numGames < 1) {
            alert('Need at least 1 game');
            return false;
        }
        
        this.teams = Array.from({length: numTeams}, (_, i) => i + 1);
        this.games = Array.from({length: numGames}, (_, i) => 
            String.fromCharCode(65 + i) // Converts 0 -> 'A', 1 -> 'B', etc.
        );
        
        return true;
    }
    
    initializeStats() {
        // Initialize team statistics
        this.teams.forEach(team => {
            const gamesCount = {};
            this.games.forEach(game => {
                gamesCount[game] = 0;
            });
            
            this.teamStats[team] = {
                gamesPlayed: 0,
                matchesPlayed: 0,
                gamesCount: gamesCount
            };
        });
        
        // Initialize game statistics
        this.games.forEach(game => {
            this.gameStats[game] = {
                matchesPlayed: 0,
                teamsPlayed: new Set()
            };
        });
    }
    
    setupEventListeners() {
        document.getElementById('generateBtn').addEventListener('click', () => {
            this.generateSchedule();
        });
        
        document.getElementById('clearBtn').addEventListener('click', () => {
            this.clearSchedule();
        });

        document.getElementById('toggleStats').addEventListener('click', () => {
            const statsContent = document.querySelector('.stats-content');
            statsContent.classList.toggle('collapsed');
            
            // Update button text
            const button = document.getElementById('toggleStats');
            button.textContent = statsContent.classList.contains('collapsed') ? 'Show Stats' : 'Hide Stats';
        });

        // Start with stats expanded
        document.querySelector('.stats-content').classList.remove('collapsed');
    }
    
    generateSchedule() {
        if (!this.initializeTeamsAndGames()) {
            return;
        }

        let bestSchedule = null;
        let bestStats = null;
        let minRounds = Infinity;
        const attempts = parseInt(document.getElementById('numAttempts').value);

        // Show progress
        const progressDiv = document.createElement('div');
        progressDiv.className = 'progress-info';
        progressDiv.style.textAlign = 'center';
        progressDiv.style.marginBottom = '20px';
        progressDiv.style.padding = '10px';
        progressDiv.style.background = '#e3f2fd';
        progressDiv.style.borderRadius = '4px';
        progressDiv.style.fontWeight = 'bold';
        document.querySelector('.controls').appendChild(progressDiv);

        for (let i = 0; i < attempts; i++) {

            this.schedule = [];
            this.initializeStats();
            
            // Generate all possible matchups
            const allMatchups = this.generateAllMatchups();
            
            // Assign games to matchups
            const matchupsWithGames = this.assignGamesToMatchups(allMatchups);
            
            // Create rounds with parallel games
            this.createRounds(matchupsWithGames);

            // Check if this is the best schedule so far
            if (this.schedule.length < minRounds) {
                minRounds = this.schedule.length;
                bestSchedule = JSON.parse(JSON.stringify(this.schedule));
                bestStats = {
                    teamStats: JSON.parse(JSON.stringify(this.teamStats)),
                    gameStats: JSON.parse(JSON.stringify(this.gameStats))
                };
            }
        }

        // Use the best schedule found
        this.schedule = bestSchedule;
        this.teamStats = bestStats.teamStats;
        this.gameStats = bestStats.gameStats;

        // Remove progress div
        progressDiv.remove();

        // Show optimization result
        const infoDiv = document.createElement('div');
        infoDiv.style.textAlign = 'center';
        infoDiv.style.marginBottom = '20px';
        infoDiv.style.padding = '10px';
        infoDiv.style.color = 'white';
        infoDiv.style.background = '#388E3C';
        infoDiv.style.borderRadius = '4px';
        infoDiv.style.fontWeight = 'bold';
        infoDiv.textContent = `Found optimal schedule with ${minRounds} rounds after ${attempts} attempts`;
        document.querySelector('.controls').appendChild(infoDiv);
        setTimeout(() => infoDiv.remove(), 5000);

        // Update header text
        document.querySelector('header p').textContent = 
            `Schedule ${this.teams.length} teams across ${this.games.length} games with optimal match distribution`;
        
        this.displaySchedule();
        this.updateStats();
    }
    
    calculateStatsFromSchedule(schedule) {
        schedule.forEach(round => {
            Object.entries(round.games).forEach(([game, matches]) => {
                if (game !== 'Bye') {
                    matches.forEach(match => {
                        if (match.length === 2) {
                            const [team1, team2] = match;
                            this.teamStats[team1].gamesPlayed++;
                            this.teamStats[team2].gamesPlayed++;
                            this.teamStats[team1].gamesCount[game]++;
                            this.teamStats[team2].gamesCount[game]++;
                            this.teamStats[team1].matchesPlayed++;
                            this.teamStats[team2].matchesPlayed++;
                            this.gameStats[game].matchesPlayed++;
                            this.gameStats[game].teamsPlayed.add(team1);
                            this.gameStats[game].teamsPlayed.add(team2);
                        }
                    });
                }
            });
        });
    }
    
    generateAllMatchups() {
        const playEachGameTwice = document.getElementById('playEachGameTwice').checked;
        const playPerfectSchedule = document.getElementById('playPerfectSchedule').checked;
        
        // Use the appropriate scheduler
        let scheduler;
        if (playPerfectSchedule) {
            if (this.teams.length !== (this.games.length * 2) + 1) {
                alert(`Perfect schedule requires ${(this.games.length * 2) + 1} teams for ${this.games.length} games`);
                return null;
            }
            scheduler = new PlayPerfectScheduler(this.teams, this.games);
        } else if (playEachGameTwice) {
            scheduler = new PlayEachGameTwiceScheduler(this.teams, this.games);
        } else {
            scheduler = new PlayEachTeamOnceScheduler(this.teams, this.games);
        }
        
        return scheduler.generateMatchups();
    }
    
    assignGamesToMatchups(matchups) {
        if (!matchups) return null;
        
        const teamGameCounts = {};
        const playEachGameTwice = document.getElementById('playEachGameTwice').checked;
        const playPerfectSchedule = document.getElementById('playPerfectSchedule').checked;
        
        // Initialize counters
        this.teams.forEach(team => {
            teamGameCounts[team] = {
                total: 0,
                byGame: {}
            };
            this.games.forEach(game => {
                teamGameCounts[team].byGame[game] = 0;
            });
        });

        // Use the appropriate scheduler
        let scheduler;
        if (playPerfectSchedule) {
            scheduler = new PlayPerfectScheduler(this.teams, this.games);
        } else if (playEachGameTwice) {
            scheduler = new PlayEachGameTwiceScheduler(this.teams, this.games);
        } else {
            scheduler = new PlayEachTeamOnceScheduler(this.teams, this.games);
        }
        
        const assignedMatchups = scheduler.assignGames(matchups, teamGameCounts);
        
        // Verify all teams have the same number of games
        const totalGames = this.teams.map(team => teamGameCounts[team].total);
        const allSame = totalGames.every(count => count === totalGames[0]);
        if (!allSame) {
            console.error('Invalid schedule: teams have different numbers of games');
            console.log('Game counts:', teamGameCounts);
            return this.assignGamesToMatchups(matchups); // Try again
        }
        
        return assignedMatchups.filter(m => m.game !== null);
    }
    
    createRounds(matchups) {
        const unscheduledMatchups = [...matchups];
        let roundNumber = 1;
        
        while (unscheduledMatchups.length > 0) {
            const round = {
                round: roundNumber,
                games: {}
            };
            
            // Initialize games for this round
            this.games.forEach(game => {
                round.games[game] = [];
            });
            
            // Track teams and games used in this round
            const usedTeams = new Set();
            const usedGames = new Set();
            
            // First pass: try to schedule one match per game type
            for (const game of this.games) {
                // Find first available matchup for this game
                const matchupIndex = unscheduledMatchups.findIndex(matchup => {
                    const [team1, team2] = matchup.teams;
                    return matchup.game === game && 
                           !usedTeams.has(team1) && 
                           !usedTeams.has(team2);
                });
                
                if (matchupIndex !== -1) {
                    const matchup = unscheduledMatchups[matchupIndex];
                    const [team1, team2] = matchup.teams;
                    
                    round.games[game].push(matchup.teams);
                    usedTeams.add(team1);
                    usedTeams.add(team2);
                    usedGames.add(game);
                    unscheduledMatchups.splice(matchupIndex, 1);
                }
            }
            
            // Second pass: try to fill in remaining matches where possible
            for (let i = unscheduledMatchups.length - 1; i >= 0; i--) {
                const matchup = unscheduledMatchups[i];
                const [team1, team2] = matchup.teams;
                const game = matchup.game;
                
                // Check if we can schedule this matchup in this round
                if (!usedTeams.has(team1) && 
                    !usedTeams.has(team2) && 
                    !usedGames.has(game)) {
                    
                    round.games[game].push(matchup.teams);
                    usedTeams.add(team1);
                    usedTeams.add(team2);
                    usedGames.add(game);
                    unscheduledMatchups.splice(i, 1);
                }
            }
            
            // Add bye rounds for unused teams
            const byeTeams = this.teams.filter(team => !usedTeams.has(team));
            if (byeTeams.length > 0) {
                round.games['Bye'] = byeTeams.map(team => [team]);
            }
            
            this.schedule.push(round);
            roundNumber++;
        }
    }
    
    updateUsedSets(round, usedPairs, usedGames) {
        Object.entries(round.games).forEach(([game, matches]) => {
            if (game !== 'Bye') {
                matches.forEach(match => {
                    if (match.length === 2) {
                        const pairKey = `${match[0]}-${match[1]}`;
                        usedPairs.add(pairKey);
                    }
                });
            }
        });
    }
    
    displaySchedule() {
        const output = document.getElementById('scheduleOutput');
        output.innerHTML = '';
        
        // Add rounds counter at the top
        const roundsCounter = document.createElement('div');
        roundsCounter.className = 'rounds-counter';
        roundsCounter.textContent = `Total Rounds: ${this.schedule.length}`;
        output.appendChild(roundsCounter);
        
        this.schedule.forEach(round => {
            const roundDiv = document.createElement('div');
            roundDiv.className = 'round';
            
            const roundHeader = document.createElement('div');
            roundHeader.className = 'round-header';
            roundHeader.textContent = `Round ${round.round}`;
            
            const roundContent = document.createElement('div');
            roundContent.className = 'round-content';
            
            Object.entries(round.games).forEach(([game, matches]) => {
                const gameSlot = document.createElement('div');
                gameSlot.className = 'game-slot';
                
                const gameTitle = document.createElement('div');
                gameTitle.className = 'game-title';
                gameTitle.textContent = game === 'Bye' ? 'Bye Round' : `Game ${game}`;
                gameSlot.appendChild(gameTitle);
                
                matches.forEach(match => {
                    const matchDiv = document.createElement('div');
                    matchDiv.className = 'match';
                    
                    if (game === 'Bye') {
                        matchDiv.innerHTML = `<span class="team" data-team="${match[0]}">Team ${match[0]}</span> - Bye`;
                    } else {
                        matchDiv.innerHTML = `
                            <span class="team" data-team="${match[0]}">Team ${match[0]}</span>
                            <span class="vs">vs</span>
                            <span class="team" data-team="${match[1]}">Team ${match[1]}</span>
                        `;
                    }
                    
                    gameSlot.appendChild(matchDiv);
                });
                
                roundContent.appendChild(gameSlot);
            });
            
            roundDiv.appendChild(roundHeader);
            roundDiv.appendChild(roundContent);
            output.appendChild(roundDiv);
        });
        
        this.addTeamClickListeners();
    }
    
    addTeamClickListeners() {
        document.querySelectorAll('.team').forEach(teamElement => {
            teamElement.addEventListener('click', (e) => {
                const teamNumber = e.target.dataset.team;
                this.highlightTeam(teamNumber);
            });
        });
    }
    
    highlightTeam(teamNumber) {
        // Remove previous highlights
        document.querySelectorAll('.team, .match').forEach(el => {
            el.classList.remove('highlighted');
        });
        
        // Highlight the clicked team
        document.querySelectorAll(`[data-team="${teamNumber}"]`).forEach(el => {
            el.classList.add('highlighted');
        });
        
        // Highlight matches containing this team
        document.querySelectorAll('.match').forEach(match => {
            const teams = Array.from(match.querySelectorAll('.team'))
                .map(team => team.dataset.team);
            if (teams.includes(teamNumber)) {
                match.classList.add('highlighted');
            }
        });
    }
    
    updateStats() {
        this.calculateStats();
        this.displayStats();
    }
    
    calculateStats() {
        // Reset stats
        this.initializeStats();
        
        // Calculate from schedule
        this.schedule.forEach(round => {
            Object.entries(round.games).forEach(([game, matches]) => {
                if (game !== 'Bye') {
                    matches.forEach(match => {
                        if (match.length === 2) {
                            match.forEach(team => {
                                this.teamStats[team].gamesPlayed++;
                                this.teamStats[team].gamesCount[game]++;
                                this.teamStats[team].matchesPlayed++;
                            });
                            
                            this.gameStats[game].matchesPlayed++;
                            match.forEach(team => this.gameStats[game].teamsPlayed.add(team));
                        }
                    });
                }
            });
        });
    }
    
    displayStats() {
        // Display team statistics
        const teamStatsDiv = document.getElementById('teamStats');
        teamStatsDiv.innerHTML = '<h3>Team Statistics</h3>';
        
        // Create a matrix of team matchups
        const teamMatchups = {};
        this.teams.forEach(team => {
            teamMatchups[team] = {};
            this.teams.forEach(otherTeam => {
                teamMatchups[team][otherTeam] = 0;
            });
        });
        
        // Count team matchups from schedule
        this.schedule.forEach(round => {
            Object.entries(round.games).forEach(([game, matches]) => {
                if (game !== 'Bye') {
                    matches.forEach(match => {
                        if (match.length === 2) {
                            const [team1, team2] = match;
                            teamMatchups[team1][team2]++;
                            teamMatchups[team2][team1]++;
                        }
                    });
                }
            });
        });
        
        // Display each team's statistics
        this.teams.forEach(team => {
            const stats = this.teamStats[team];
            const statItem = document.createElement('div');
            statItem.className = 'stat-item team-detail';
            
            // Calculate total games for this team
            const totalGames = Object.values(stats.gamesCount).reduce((sum, count) => sum + count, 0);
            
            // Create game count display
            const gameCountsHtml = Object.entries(stats.gamesCount)
                .map(([game, count]) => {
                    const style = count === 0 ? 'color: red; font-weight: bold;' : '';
                    return `<span style="${style}">Game ${game}: ${count}</span>`;
                })
                .join(', ');
            
            // Create team matchups display
            const matchupsHtml = this.teams
                .filter(otherTeam => otherTeam !== team)
                .map(otherTeam => {
                    const matchCount = teamMatchups[team][otherTeam];
                    const style = matchCount === 0 ? 'color: red; font-weight: bold;' : '';
                    return `<div class="matchup-item" style="${style}">Team ${otherTeam}: ${matchCount}</div>`;
                })
                .join('');
            
            statItem.innerHTML = `
                <div class="team-header">Team ${team}</div>
                <div class="total-games">Total Games: ${totalGames}</div>
                <div class="game-counts">Games by Type: ${gameCountsHtml}</div>
                <div class="team-matchups">Team Matchups: ${matchupsHtml}</div>
            `;
            teamStatsDiv.appendChild(statItem);
        });
        
        // Display game statistics
        const gameStatsDiv = document.getElementById('gameStats');
        gameStatsDiv.innerHTML = '<h3>Game Statistics</h3>';
        
        this.games.forEach(game => {
            const stats = this.gameStats[game];
            const statItem = document.createElement('div');
            statItem.className = 'stat-item game-detail';
            
            // Count how many times each team played this game
            const teamCounts = {};
            this.teams.forEach(team => {
                teamCounts[team] = this.teamStats[team].gamesCount[game];
            });
            
            const teamCountsHtml = Object.entries(teamCounts)
                .map(([team, count]) => {
                    const style = count === 0 ? 'color: red; font-weight: bold;' : '';
                    return `<span style="${style}">Team ${team}: ${count}</span>`;
                })
                .join(', ');
            
            statItem.innerHTML = `
                <div class="game-header">Game ${game}</div>
                <div class="team-counts">Team Usage: ${teamCountsHtml}</div>
                <div class="total-matches">Total Matches: ${stats.matchesPlayed}</div>
            `;
            gameStatsDiv.appendChild(statItem);
        });
    }
    
    clearSchedule() {
        this.schedule = [];
        this.initializeStats();
        document.getElementById('scheduleOutput').innerHTML = '';
        document.getElementById('teamStats').innerHTML = '<h3>Team Statistics</h3>';
        document.getElementById('gameStats').innerHTML = '<h3>Game Statistics</h3>';
    }
}

// Initialize the application when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new GameScheduler();
});
